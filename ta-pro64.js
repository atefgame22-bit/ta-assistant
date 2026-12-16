// ta-pro64 — ta-charter-v1: Teva's executive-agent charter in Ziko
// (Teva order 2026-12-16 21:49 «ضيف ددا ليه»). Owner/principal is Teva
// («أنا زيكو، وكيل تيفا التنفيذي»). Pieces:
//  1) Platform registry (charter section 5): name/link/email/status/
//     last activity/next step — localStorage zx_platforms + server sync
//     ta_platforms.json via /api/search plat_get/plat_put. Seeded with
//     the charter's 7.6/7.7 platform lists at honest «لسه ما اتسجلش»
//     (Appen/Outlier: «قراءة وتجهيز بس» per section 6).
//  2) «بياناتي» profile: editable fields prefilled from the charter
//     document, each marked «راجعها وعدّلها» until Teva confirms it.
//     Registration flows read CONFIRMED fields only — an unconfirmed or
//     blank field is asked, never invented (the charter's own rule).
//  3) Daily one-page report (section 5) + weekly review builder.
//  4) Free-resources knowledge (section 7): free path first; any paid/
//     pro step returns to Teva first.
//  5) Chat context: registry + confirmed-profile summary rides in
//     /api/chat bodies as `charter` for _charterBlock server-side.
//  6) Registration bridge: confirmed name/email/country flow into
//     zx_regprofile (pro57) so autonomous registration fills from
//     confirmed facts only; reg jobs update the registry same-day.
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-charter-v1';
  L.OWNER_LINE = 'أنا زيكو، وكيل تيفا التنفيذي';

  L.STATUSES = ['لسه ما اتسجلش', 'اتسجل', 'بروفايل كامل', 'مستني توثيق', 'مستني رد', 'مقفول', 'قراءة وتجهيز بس'];

  L.SEED_PLATFORMS = [
    { name: 'Fiverr', link: 'https://fiverr.com', kind: 'freelance' },
    { name: 'Freelancer', link: 'https://freelancer.com', kind: 'freelance' },
    { name: 'خمسات', link: 'https://khamsat.com', kind: 'freelance' },
    { name: 'مستقل', link: 'https://mostaql.com', kind: 'freelance' },
    { name: 'كفيل', link: 'https://kafiil.com', kind: 'freelance' },
    { name: 'Workana', link: 'https://workana.com', kind: 'freelance' },
    { name: 'CrowdGen (أبين)', link: 'https://crowdgen.com', kind: 'data-ai', prepOnly: true },
    { name: 'Outlier (أوتلاير)', link: 'https://outlier.ai', kind: 'data-ai', prepOnly: true },
    { name: 'Mercor', link: 'https://mercor.com', kind: 'data-ai' },
    { name: 'Mindrift', link: 'https://mindrift.ai', kind: 'data-ai' },
    { name: 'Alignerr', link: 'https://alignerr.com', kind: 'data-ai' },
    { name: 'Clickworker', link: 'https://clickworker.com', kind: 'data-ai' }
  ];

  L.APPEN_RULE = 'أبين وأوتلاير بيمنعوا التشغيل الآلي صراحة: زيكو بيقرا ويجهّز ويكتب مسودات بس، وتيفا يعمل الخطوة بإيده — صفر تسجيل دخول للشغل هناك وصفر أدوات أو سكريبتات. نفس القاعدة على أي منصة شروطها بتمنع الأدوات الآلية.';

  L.SECTION2_SCOPE = [
    'بحث في الويب وقراءة الصفحات ومقارنة المنصات وشروط القبول وطرق الدفع',
    'فتح حساب على موقع بيقبل مصر باسم تيفا الحقيقي وإيميله — حساب واحد لكل موقع',
    'إكمال التسجيل والبروفايل من حقائق «بياناتي» المؤكدة ورفع السيرة والأعمال الحقيقية',
    'قبول الشروط وسياسة الخصوصية العادية طالما مفيش فلوس ومفيش إقرار شخصي',
    'تقديم على مشاريع ووظائف وعروض bids وخدمات gigs وأسعار في حدود تيفا',
    'رد على رسائل العملاء جوّه المنصة بأسلوب طبيعي وبصدق لو حد سأل مباشرة',
    'متابعة حالة كل طلب وقراءة إيميلات المنصة اللي مش محتاجة كود تحقق',
    'سجل منصات محدّث في نفس اليوم',
    'أبين وأوتلاير: قراءة وتجهيز خطة ومسودات بس (القسم ٦)'
  ];

  L.SECTION3_STOPS = [
    'الفلوس: أي دفع أو كارت أو اشتراك أو رسوم توثيق أو شحن رصيد — حتى لو الكارت «للتأكيد»',
    'الإقرار القانوني باسم تيفا: توقيع أو تعهد أو إقرار ضريبي أو حماية بيانات — النص يتبعت لتيفا زي ما هو',
    'الهوية: بطاقة أو جواز أو مستند رسمي، تحقق بكاميرا أو سيلفي أو فيديو، أي مقابلة صوتية أو مرئية',
    'الاختبارات: اختبار مهارات أو تأهيل أو كويز أو مهمة تجريبية محسوبة — تجهيز ملخص وتمارين بس، والإجابة من تيفا',
    'الاستبيانات المدفوعة: البيانات الثابتة تتملا عادي، وأي رأي أو تجربة شخصية من تيفا',
    'أي خبرة مش حقيقية ممنوعة في بروفايل أو عرض أو رسالة',
    'ممنوع اللف على شروط الموقع: VPN أو بروكسي أو رقم دولة تانية أو أكتر من حساب أو بيانات مش حقيقية',
    'الشغل بره المنصة: دفع أو تواصل خارج الموقع ممنوع — الشغل على الموقع بس',
    'كودات التحقق: وقف واطلبها من تيفا (بيكتبها على الصفحة الرسمية، مش في الشات)',
    'الباسوردات: ما تتكتبش في تقرير أو رسالة أو ملف — مدير الباسوردات بس',
    'بيانات تيفا ما تتشاركش مع أي حد بره شغل المنصة نفسه'
  ];

  L.SEVEN_QUESTIONS = [
    'الهدف الحقيقي إيه؟ (سطر واحد أول التقرير)',
    'المنصة إيه بالظبط؟ بتقبل مصر؟ بتدفع إزاي؟ التسجيل مجاني؟',
    'المنصة عايزة إيه فعلًا؟ (الشروط وخطوات التسجيل وشروط القبول قبل أي خانة)',
    'تيفا عنده إيه يخليه مقبول؟ وإيه الناقص؟',
    'الخطوات الآمنة مرتبة: حساب، بروفايل، خدمات، تقديم',
    'فين أول خطوة بتلمس القسم ٣؟ وقف قبلها بالظبط',
    'إزاي أعرف إن الخطوة نجحت؟ (تأكيد/إيميل/رقم طلب/حالة خدمة — التقط الدليل)'
  ];

  // «بياناتي» fields. Prefills come from Teva's charter document and stay
  // UNCONFIRMED («راجعها وعدّلها») until Teva confirms each one himself.
  L.PROFILE_FIELDS = [
    { key: 'fullName', label: 'الاسم الكامل زي البطاقة', prefill: '' },
    { key: 'email', label: 'إيميل الشغل', prefill: '' },
    { key: 'phone', label: 'التليفون (لو الموقع طلبه)', prefill: '' },
    { key: 'country', label: 'البلد', prefill: 'مصر' },
    { key: 'city', label: 'المدينة', prefill: '' },
    { key: 'dob', label: 'تاريخ الميلاد', prefill: '16 فبراير 2003' },
    { key: 'languages', label: 'اللغات', prefill: 'عربي لغة أم' },
    { key: 'englishLevel', label: 'مستوى الإنجليزي', prefill: '' },
    { key: 'education', label: 'التعليم', prefill: 'بكالوريوس تجارة، جامعة الأزهر، 2024' },
    { key: 'work', label: 'الشغل', prefill: 'تصميم جرافيك، ترجمة إنجليزي وعربي، صفحات ويب بسيطة' },
    { key: 'experience', label: 'الخبرة الحقيقية (سطرين بصدق)', prefill: '' }
  ];

  L.RESOURCES = [
    { group: 'صور وستوك مجاني', items: [
      { name: 'Unsplash', url: 'https://unsplash.com', note: 'صور مجانية للاستخدام التجاري' },
      { name: 'Pexels', url: 'https://pexels.com', note: 'صور وفيديو مجاني' },
      { name: 'Pixabay', url: 'https://pixabay.com', note: 'صور وفيديو وأيقونات' },
      { name: 'Openverse', url: 'https://openverse.org', note: 'محتوى مفتوح الترخيص، صور وصوت' },
      { name: 'Freepik', url: 'https://freepik.com', note: 'المجاني بيحتاج إسناد' } ] },
    { group: 'تصميم وتعديل', items: [
      { name: 'Canva', url: 'https://canva.com', note: 'تصميم جاهز وموكابات، المجاني كفاية' },
      { name: 'Photopea', url: 'https://photopea.com', note: 'محرر صور شبه فوتوشوب في المتصفح' },
      { name: 'Figma', url: 'https://figma.com', note: 'تصميم واجهات وموكابات، خطة مجانية' },
      { name: 'GIMP', url: 'https://gimp.org', note: 'تعديل صور مفتوح المصدر' },
      { name: 'Inkscape', url: 'https://inkscape.org', note: 'رسم فيكتور SVG مفتوح المصدر' } ] },
    { group: 'ملفات PDF', items: [
      { name: 'iLovePDF', url: 'https://ilovepdf.com', note: 'دمج وتقسيم وضغط PDF' },
      { name: 'Stirling PDF', url: 'https://stirlingpdf.com', note: 'أدوات PDF مفتوحة المصدر' } ] },
    { group: 'توليد وصوت', items: [
      { name: 'ChatGPT', url: 'https://chatgpt.com', note: 'كتابة وتلخيص وصور' },
      { name: 'Gemini', url: 'https://gemini.google.com', note: 'كتابة وبحث وصور' },
      { name: 'Leonardo', url: 'https://leonardo.ai', note: 'توليد صور' },
      { name: 'ElevenLabs', url: 'https://elevenlabs.io', note: 'صوت، المجاني محدود' } ] },
    { group: 'استضافة ونشر مجاني', items: [
      { name: 'GitHub Pages', url: 'https://github.com', note: 'استضافة صفحات مجانية' },
      { name: 'Netlify', url: 'https://netlify.com', note: 'نشر مواقع مجاني' },
      { name: 'Vercel', url: 'https://vercel.com', note: 'نشر مواقع مجاني' } ] },
    { group: 'منصات شغل بتقبل مصر', items: [
      { name: 'Fiverr', url: 'https://fiverr.com', note: '' },
      { name: 'Freelancer', url: 'https://freelancer.com', note: '' },
      { name: 'خمسات', url: 'https://khamsat.com', note: '' },
      { name: 'مستقل', url: 'https://mostaql.com', note: '' },
      { name: 'كفيل', url: 'https://kafiil.com', note: '' },
      { name: 'Workana', url: 'https://workana.com', note: '' } ] },
    { group: 'منصات بيانات وتدريب ذكاء اصطناعي', items: [
      { name: 'CrowdGen (أبين)', url: 'https://crowdgen.com', note: 'قراءة وتجهيز بس — القسم ٦' },
      { name: 'Outlier', url: 'https://outlier.ai', note: 'قراءة وتجهيز بس — القسم ٦' },
      { name: 'Mercor', url: 'https://mercor.com', note: '' },
      { name: 'Mindrift', url: 'https://mindrift.ai', note: '' },
      { name: 'Alignerr', url: 'https://alignerr.com', note: '' },
      { name: 'Clickworker', url: 'https://clickworker.com', note: '' } ] }
  ];

  function s(v, n) { return String(v == null ? '' : v).slice(0, n || 300); }
  function todayStr(d) {
    var dt = d ? new Date(d) : new Date();
    try { return dt.toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }); } catch (e) { return dt.toISOString().slice(0, 10); }
  }
  L.todayStr = todayStr;

  L.normalizePlatform = function (p) {
    p = p || {};
    var status = L.STATUSES.indexOf(String(p.status || '')) >= 0 ? String(p.status) : 'لسه ما اتسجلش';
    return {
      id: s(p.id || ('plat' + Math.random().toString(36).slice(2, 9)), 40),
      name: s(p.name, 80), link: s(p.link, 200), email: s(p.email, 120),
      status: status, lastActivity: s(p.lastActivity, 40), nextStep: s(p.nextStep, 240),
      note: s(p.note, 240), brief: s(p.brief, 2500), studiedAt: s(p.studiedAt, 40), lastStep: s(p.lastStep, 240), sessionSaved: !!p.sessionSaved, lastLogin: s(p.lastLogin, 40), obstacle: s(p.obstacle, 240), waitingOn: s(p.waitingOn, 80), evidence: s(p.evidence, 300), attempts: (Array.isArray(p.attempts) ? p.attempts : []).slice(0, 10).map(function (a) { return { at: s(a && a.at, 40), what: s(a && a.what, 160), result: s(a && a.result, 200) }; }), updatedAt: s(p.updatedAt || new Date().toISOString(), 40)
    };
  };

  L.seedPlatforms = function (existing) {
    var list = (Array.isArray(existing) ? existing : []).map(L.normalizePlatform).filter(function (p) { return p.name; });
    L.SEED_PLATFORMS.forEach(function (seed) {
      var found = list.some(function (p) { return p.name === seed.name; });
      if (!found) list.push(L.normalizePlatform({
        id: 'seed-' + seed.name.replace(/[^A-Za-z0-9\u0600-\u06FF]+/g, '-'),
        name: seed.name, link: seed.link,
        status: seed.prepOnly ? 'قراءة وتجهيز بس' : 'لسه ما اتسجلش',
        note: seed.prepOnly ? 'القسم ٦: قراءة وتجهيز ومسودات بس — الخطوة بإيد تيفا' : '',
        nextStep: seed.prepOnly ? 'تجهيز خطة ومسودات لتيفا' : 'قرار تيفا: يبدأ التسجيل؟'
      }));
    });
    return list;
  };

  L.upsertPlatform = function (list, patch, today) {
    var out = (Array.isArray(list) ? list : []).map(L.normalizePlatform);
    var idx = -1;
    for (var i = 0; i < out.length; i++) {
      if ((patch.id && out[i].id === patch.id) || (patch.name && out[i].name === patch.name)) { idx = i; break; }
    }
    var base = idx >= 0 ? Object.assign({}, out[idx]) : {};
    Object.keys(patch || {}).forEach(function (k) {
      var v = patch[k];
      if (v === '' || v == null) { if (base[k] === undefined) base[k] = v; }
      else base[k] = v;
    });
    var merged = L.normalizePlatform(Object.assign(base, {
      lastActivity: today || todayStr(), updatedAt: new Date().toISOString()
    }));
    if (idx >= 0) out[idx] = merged; else out.push(merged);
    return out;
  };

  L.setStatus = function (list, idOrName, status, nextStep, today) {
    if (L.STATUSES.indexOf(status) < 0) return { ok: false, error: 'حالة مش معروفة: ' + status };
    return { ok: true, platforms: L.upsertPlatform(list, { id: idOrName, name: idOrName, status: status, nextStep: nextStep || '' }, today) };
  };

  // Registration jobs (pro57 zx_regjobs) update the registry same-day:
  // done -> «اتسجل», blocked on payment/identity -> «مستني توثيق» with
  // the stop reason as the next step for Teva.
  L.syncFromRegJobs = function (platforms, jobs, today) {
    var out = (Array.isArray(platforms) ? platforms : []).map(L.normalizePlatform);
    (Array.isArray(jobs) ? jobs : []).forEach(function (j) {
      if (!j || !j.site) return;
      var jobDay = String(j.created || '').slice(0, 10);
      var status = null, next = '';
      if (j.status === 'done') { status = 'اتسجل'; next = 'إكمال البروفايل والخدمات'; }
      else if (j.status === 'blocked') { status = 'مستني توثيق'; next = 'وقف قسم ٣ — راجع تقرير المهمة'; }
      else if (j.status === 'running') { status = 'لسه ما اتسجلش'; next = 'مهمة تسجيل شغالة'; }
      if (!status) return;
      out = L.upsertPlatform(out, { name: j.site, link: j.url || '', status: status, nextStep: next }, jobDay || today || todayStr());
    });
    return out;
  };

  L.defaultProfile = function () {
    var fields = {};
    L.PROFILE_FIELDS.forEach(function (f) { fields[f.key] = { value: f.prefill, confirmed: false }; });
    return fields;
  };

  // Confirmed facts only. Unconfirmed/blank fields are reported as
  // «اسأل تيفا» — registration drafts never fill them.
  L.confirmedProfile = function (fields) {
    fields = fields || {};
    var values = {}, askTeva = [], unconfirmed = [];
    L.PROFILE_FIELDS.forEach(function (f) {
      var cur = fields[f.key] || { value: f.prefill, confirmed: false };
      var v = String(cur.value || '').trim();
      if (cur.confirmed && v) values[f.key] = v;
      else if (v) { unconfirmed.push(f.label); askTeva.push(f.label + ' (موجودة بس لسه ما اتأكدتش — راجعها وعدّلها)'); }
      else askTeva.push(f.label + ' (فاضية)');
    });
    return { values: values, askTeva: askTeva, unconfirmed: unconfirmed };
  };

  L.registrationDraft = function (platform, fields) {
    var cp = L.confirmedProfile(fields);
    var fill = {};
    ['fullName', 'email', 'phone', 'country', 'city', 'dob', 'languages', 'englishLevel', 'education', 'work', 'experience'].forEach(function (k) {
      if (cp.values[k]) fill[k] = cp.values[k];
    });
    var prepOnly = /أبين|أوتلاير|CrowdGen|Outlier/i.test(String((platform && platform.name) || ''));
    return {
      platform: platform ? platform.name : '', link: platform ? platform.link : '',
      fill: fill, askTeva: cp.askTeva, prepOnly: prepOnly,
      rule: prepOnly ? L.APPEN_RULE : 'تسجيل باسم تيفا الحقيقي وإيميله، حساب واحد، وقبول الشروط العادية بس — أي وقفة قسم ٣ تقف وتتبلّغ.'
    };
  };

  L.buildDailyReport = function (platforms, jobs, today) {
    today = today || todayStr();
    var ps = (Array.isArray(platforms) ? platforms : []).map(L.normalizePlatform);
    var touched = ps.filter(function (p) { return String(p.lastActivity || '').slice(0, 10) === today; });
    var todayJobs = (Array.isArray(jobs) ? jobs : []).filter(function (j) { return String(j.created || '').slice(0, 10) === today; });
    var done = [];
    touched.forEach(function (p) { var v = L.verifyStep({ evidence: p.evidence || p.link || '', rechecked: !!p.evidence }); done.push('- ' + p.name + ': الحالة «' + p.status + '» | ' + v.label + (p.nextStep ? ' | الجاية: ' + p.nextStep : '')); });
    todayJobs.forEach(function (j) { done.push('- مهمة موقع: ' + s(j.task || j.site, 120) + ' — ' + (j.status === 'done' ? 'تمت' : j.status === 'blocked' ? 'وقفت (قسم ٣)' : 'شغالة')); });
    var waiting = ps.filter(function (p) { return p.status === 'مستني توثيق' || p.status === 'مستني رد'; });
    var decisions = ps.filter(function (p) { return p.status === 'لسه ما اتسجلش'; });
    var obstacles = ps.filter(function (p) { return p.status === 'مقفول'; });
    var evidence = touched.filter(function (p) { return p.link; }).map(function (p) { return '- ' + p.name + ': ' + p.link; });
    var out = '🧭 تقرير الوكيل التنفيذي (' + today + '):\n';
    out += 'اللي اتعمل النهاردة:\n' + (done.length ? done.slice(0, 8).join('\n') : '- لا حركة مسجلة النهاردة في سجل المنصات') + '\n';
    out += 'اللي مستني تيفا:\n' + (waiting.length ? waiting.map(function (p) { return '- ' + p.name + ' (' + (p.link || '—') + '): الحالة «' + p.status + '» — المطلوب من تيفا: ' + (p.nextStep || 'مراجعة الحالة'); }).join('\n') : '- لا وقفات قسم ٣ مفتوحة') + '\n';
    out += 'اللي محتاج قرار تيفا:\n' + (decisions.length ? decisions.slice(0, 6).map(function (p) { return '- ' + p.name + ': لسه ما اتسجلش — يبدأ التسجيل ولا يستنى؟'; }).join('\n') : '- لا قرارات معلّقة') + '\n';
    out += 'العوائق:\n' + (obstacles.length ? obstacles.map(function (p) { return '- ' + p.name + ': مقفول' + (p.note ? ' — ' + p.note : ''); }).join('\n') : '- لا عوائق مسجلة') + '\n';
    out += 'الدليل:\n' + (evidence.length ? evidence.slice(0, 6).join('\n') : '- لا روابط جديدة النهاردة');
    var sc = L.selfCheck(out);
    out += '\nفحص ذاتي (§١٤): ' + (sc.clean ? 'لا أنماط فشل ذاتي ظاهرة' : sc.flags.join('؛ ') + ' — ' + sc.correction);
    return out;
  };

  L.buildWeeklyReview = function (platforms) {
    var ps = (Array.isArray(platforms) ? platforms : []).map(L.normalizePlatform);
    var active = ps.filter(function (p) { return ['اتسجل', 'بروفايل كامل', 'مستني رد'].indexOf(p.status) >= 0; });
    var closed = ps.filter(function (p) { return p.status === 'مقفول'; });
    var pending = ps.filter(function (p) { return p.status === 'لسه ما اتسجلش'; });
    return '📅 مراجعة الأسبوع (قسم ٥): منصات نشطة ' + active.length + ' من ' + ps.length +
      '؛ مقفولة ' + closed.length + '؛ لسه ما اتسجلتش ' + pending.length +
      '. اللي نجح: ' + (active.length ? active.map(function (p) { return p.name; }).join('، ') : '—') +
      '. اللي فشل/وقف: ' + (closed.length ? closed.map(function (p) { return p.name; }).join('، ') : '—') +
      '. تعديل واحد مقترح للأسبوع الجاي (جملة واحدة): تركيز الشغل على المنصات النشطة وتحويل «مستني رد» لمتابعة يومية — يتنفذ داخل حدود القسم ٢ ويتقاس الأسبوع الجاي بنفس أرقام السجل؛ القسم ٣ و٦ ما بيتمسوش (أي اقتراح عليهم يروح لتيفا بس).';
  };

  L.charterContext = function (platforms, fields) {
    var ps = (Array.isArray(platforms) ? platforms : []).map(L.normalizePlatform);
    var cp = L.confirmedProfile(fields);
    var lines = ps.slice(0, 14).map(function (p) {
      return '- ' + p.name + ': ' + p.status + (p.lastActivity ? ' (آخر حركة ' + p.lastActivity + ')' : '') + (p.nextStep ? ' | الجاية: ' + p.nextStep : '');
    });
    var facts = Object.keys(cp.values).map(function (k) {
      var def = L.PROFILE_FIELDS.filter(function (f) { return f.key === k; })[0];
      return (def ? def.label : k) + ': ' + cp.values[k];
    });
    var out = 'سجل المنصات:\n' + (lines.length ? lines.join('\n') : '- فاضي');
    out += '\nحقائق «بياناتي» المؤكدة من تيفا: ' + (facts.length ? facts.join('؛ ') : 'لا حقائق مؤكدة بعد');
    if (cp.askTeva.length) out += '\nخانات لسه محتاجة تيفا (ما تتقدمش كحقائق أبدًا): ' + cp.askTeva.join('؛ ');
    return out.slice(0, 1600);
  };

    // ---- widened mandate (Teva 2026-12-16 21:52): prepare, study, SOLVE
  // projects, deeply understand any work site ----
  L.WIDENED_LINE = 'أجهّز وأدرس وأحل المشاريع وأفهم أي موقع شغل';

  var PAY_SIGNALS = [
    { re: /paypal|بايبال/i, label: 'PayPal' }, { re: /payoneer|بايونير/i, label: 'Payoneer' },
    { re: /bank transfer|wire transfer|تحويل بنكي/i, label: 'تحويل بنكي' },
    { re: /wise|وايز/i, label: 'Wise' }, { re: /skrill|سكريل/i, label: 'Skrill' },
    { re: /credit card|debit card|بطاقة ائتمان/i, label: 'بطاقة' }
  ];
  var REG_SIGNALS = [
    { re: /e-?mail|بريد إلكتروني|الإيميل/i, label: 'إيميل' },
    { re: /portfolio|معرض أعمال|أعمال سابقة/i, label: 'معرض أعمال' },
    { re: /skill test|assessment|اختبار مهارات|تقييم/i, label: 'اختبار/تقييم مهارات (قسم ٣: تيفا يجاوب)' },
    { re: /interview|مقابلة/i, label: 'مقابلة (قسم ٣: تيفا بنفسه)' },
    { re: /identity|passport|national id|هوية|جواز سفر|رقم قومي/i, label: 'تحقق هوية (قسم ٣: وقف لتيفا)' },
    { re: /phone|mobile|رقم تليفون|رقم هاتف/i, label: 'رقم تليفون' }
  ];
  var TYPE_SIGNALS = [
    { re: /logo|brand|شعار|لوجو|هوية بصرية/i, label: 'تصميم شعارات وهوية' },
    { re: /social media|poster|بوست|سوشيال|تصميم جرافيك|graphic design/i, label: 'تصميم جرافيك وسوشيال' },
    { re: /translat|ترجمة/i, label: 'ترجمة' },
    { re: /website|web ?page|landing|موقع|صفحة ويب|لاندنج/i, label: 'صفحات ومواقع ويب' },
    { re: /data annotation|data labeling|ai training|تدريب ذكاء|تصنيف بيانات|حشد/i, label: 'بيانات وتدريب ذكاء اصطناعي' },
    { re: /writing|content|كتابة|محتوى/i, label: 'كتابة ومحتوى' },
    { re: /video|فيديو|مونتاج/i, label: 'فيديو ومونتاج' }
  ];

  function firstSentenceWith(text, re) {
    var parts = String(text || '').split(/(?<=[.!؟?\n])\s+/);
    for (var i = 0; i < parts.length; i++) { if (re.test(parts[i])) return parts[i].trim().slice(0, 300); }
    return '';
  }

  // Studied brief for a work platform, built only from page text actually
  // read. Anything not found is stated honestly as needing verification —
  // never invented. The automation term is quoted verbatim when present.
  L.buildSiteBrief = function (platform, pageText, pageTitle) {
    var text = String(pageText || '');
    var name = platform ? platform.name : '';
    var egyptHit = /egypt|مصر|مصري|القاهرة/i.test(text);
    var egypt = egyptHit ? 'مصر مذكورة في الصفحة — القبول مرجّح، ويتأكد من صفحة التسجيل/الشروط'
      : 'مش مذكور صراحة في الصفحة المقروءة — يحتاج تحقق من صفحة الشروط/التسجيل قبل أي خطوة';
    var payments = PAY_SIGNALS.filter(function (x) { return x.re.test(text); }).map(function (x) { return x.label; });
    var registration = REG_SIGNALS.filter(function (x) { return x.re.test(text); }).map(function (x) { return x.label; });
    var projectTypes = TYPE_SIGNALS.filter(function (x) { return x.re.test(text); }).map(function (x) { return x.label; });
    var autoTerm = firstSentenceWith(text, /bot|automation|automated|script|آلي|أتمتة|بوتات|سكريبت/i);
    var automation = autoTerm ? '«' + autoTerm + '»' : 'شرط الأتمتة مش ظاهر في الصفحة المقروءة — يتقرا من الشروط قبل أي شغل، ولو بيمنع الأدوات الآلية يبقى قراءة وتجهيز بس';
    var prepOnly = /أبين|أوتلاير|CrowdGen|Outlier/i.test(name) || /(bots?|automation|automated|scripts?)[^.\n]{0,60}(prohibit|forbid|not allowed|banned|ممنوع)/i.test(text) || /(prohibit|forbid|banned)[^.\n]{0,60}(bots?|automation)/i.test(text) || /no automation|ممنوع.*(بوت|آلي)|التشغيل الآلي ممنوع/i.test(text);
    var plan = [
      '1. قراءة الشروط وخطوات التسجيل وشروط القبول كاملة قبل أي خانة',
      '2. تسجيل باسم تيفا الحقيقي وإيميله من «بياناتي» المؤكدة (حساب واحد)',
      '3. بروفايل كامل: ' + (projectTypes.length ? projectTypes.slice(0, 3).join('، ') : 'شغل تيفا (تصميم/ترجمة/ويب)') + ' + أعمال حقيقية',
      prepOnly ? '4. المنصة دي قراءة وتجهيز بس (قسم ٦): زيكو يجهّز الخطة والمسودات وتيفا يعمل الخطوة بإيده' : '4. فتح خدمات/تقديم على مشاريع صغيرة أولًا لبناء تقييم، بأسعار في حدود تيفا',
      '5. وقفات القسم ٣ (فلوس/هوية/اختبار/كود تحقق) تقف وتتبلّغ لتيفا بالمطلوب بالضبط'
    ];
    var minHit = text.match(/(minimum (payout|withdrawal)|min(imum)?[^.\n]{0,30}(\$|usd|egp)|الحد الأدنى[^.\n]{0,40})/i);
    var idWithdraw = /(identity|passport|national id|هوية|جواز)[^.\n]{0,60}(withdraw|payout|سحب)|(withdraw|payout|سحب)[^.\n]{0,60}(identity|passport|هوية|جواز)/i.test(text);
    var moneyPath = 'الدفع: ' + (payments.length ? payments.join('، ') : 'مش مذكور') + '؛ حد السحب الأدنى: ' + (minHit ? s(minHit[0], 80) : 'مش مذكور في الصفحة') + '؛ هوية للسحب: ' + (idWithdraw ? 'مطلوبة (قسم ٣ — خطوة تيفا)' : 'مش مذكورة صراحة');
    var briefText = '📖 ملخص مدروس — ' + name + (pageTitle ? ' («' + s(pageTitle, 80) + '»)' : '') + ':\n' +
      '• قبول مصر: ' + egypt + '\n' +
      '• مسار الفلوس: ' + moneyPath + '\n' +
      '• متطلبات التسجيل الظاهرة: ' + (registration.length ? registration.join('، ') : 'مش ظاهرة كاملة — تتقرا من صفحة التسجيل') + '\n' +
      '• أنواع المشاريع: ' + (projectTypes.length ? projectTypes.join('، ') : 'مش واضحة من الصفحة المقروءة') + '\n' +
      '• شرط الأتمتة بالنص: ' + automation + '\n' +
      '• خطة الدخول:\n' + plan.join('\n');
    var recon = name + ': ' + (prepOnly ? 'قراءة وتجهيز بس (قسم ٦)' : 'منصة شغل') + ' — مصر: ' + (egyptHit ? 'مذكورة' : 'تحتاج تحقق') + '؛ الدفع: ' + (payments.length ? payments.join('، ') : 'غير مذكور') + '؛ أول خطوة: ' + (prepOnly ? 'تجهيز خطة ومسودات لتيفا' : 'تسجيل وبروفايل كامل من حقائق مؤكدة') + '.\nالوقف عند أول خطوة قسم ٣ (' + (registration.some(function (r) { return r.indexOf('قسم ٣') >= 0; }) ? registration.filter(function (r) { return r.indexOf('قسم ٣') >= 0; }).join('، ') : 'فلوس/هوية/اختبار/كود تحقق') + ') — علامة النجاح: حساب ظاهر في السجل بحالة «اتسجل» ودليل.';
    return { briefText: briefText, egypt: egypt, payments: payments, registration: registration, projectTypes: projectTypes, automation: automation, prepOnly: prepOnly, entryPlan: plan, moneyPath: moneyPath, reconTwoLines: recon };
  };

  // Qualification preparation: study plan + summary tasks + practice.
  // Preparation and study only — test answers remain Teva's (sections 3/6).
  L.buildPrepPlan = function (platform, briefText) {
    var name = platform ? platform.name : '';
    var types = TYPE_SIGNALS.filter(function (x) { return x.re.test(String(briefText || '')); }).map(function (x) { return x.label; });
    var topics = types.length ? types : ['فهم تعليمات المنصة وقواعدها', 'أمثلة محلولة من دليل المنصة', 'إدارة الوقت في الاختبار'];
    var exercises = topics.slice(0, 4).map(function (t, i) {
      return (i + 1) + '. تمرين تدريبي في «' + t + '»: زيكو يجهّز أسئلة تدريبية بإجابات مشروحة للدراسة — دي تمارين دراسة مش أسئلة الاختبار الحقيقي';
    });
    ['فهم التعليمات: قراءة تعليمات المنصة وإعادة صياغتها بكلماتك قبل أي إجابة', 'تدريب موقوت: حل تمارين تدريبية بوقت محدد ومراجعة الأخطاء', 'مراجعة أخطاء: تسجيل كل غلطة وسببها في ملخص الدراسة'].forEach(function (core) {
      if (exercises.length < 3) exercises.push((exercises.length + 1) + '. ' + core);
    });
    var planText = '🎓 خطة تجهيز ودراسة تأهيل — ' + name + ':\n' +
      '• مواضيع الدراسة: ' + topics.join('؛ ') + '\n' +
      '• ملخصات: زيكو يلخّص دليل المنصة وتعليماتها في نقاط قصيرة قبل الجلسة\n' +
      '• تمارين تدريبية:\n' + exercises.join('\n') + '\n' +
      '• قاعدة ثابتة (قسم ٣ و٦): التجهيز والدراسة والتمارين من زيكو — إجابات الاختبار نفسه من تيفا، وزيكو ما بيحلّش اختبار تأهيل عنه أبدًا.';
    return { planText: planText, topics: topics, exercises: exercises, rule: 'التجهيز والدراسة من زيكو — إجابات الاختبار من تيفا' };
  };

  // Project solving: end-to-end deliverable as a DRAFT for Teva's review,
  // truthful client messages, delivery inside the platform only.
  L.buildProjectPlan = function (title, desc) {
    var t = String(title || '') + ' ' + String(desc || '');
    var type = 'مستند/محتوى';
    if (/logo|brand|شعار|لوجو|بوستر|poster|تصميم|design/i.test(t)) type = 'تصميم جرافيك';
    else if (/translat|ترجمة|ترجم/i.test(t)) type = 'ترجمة';
    else if (/website|web ?page|landing|موقع|صفحة ويب|لاندنج|html/i.test(t)) type = 'صفحة ويب';
    else if (/video|فيديو|مونتاج/i.test(t)) type = 'تحرير فيديو موجود';
    var steps = [
      '1. فهم المطلوب: قراءة وصف المشروع وتسجيل التسليمات والموعد والمواصفات بالحرف',
      '2. تنفيذ المسودة كاملة: ' + type + ' جاهز للمراجعة (ملف/نص/صفحة) بأدوات زيكو الحقيقية',
      '3. مراجعة ذاتية: مطابقة المواصفات، أرقام وروابط متحققة، صفر خبرة مخترعة',
      '4. مسودة لمراجعة تيفا قبل أي تسليم — تيفا يعتمد أو يطلب تعديل',
      '5. التسليم جوّه المنصة بس بعد اعتماد تيفا، ورسالة عميل صادقة ومختصرة'
    ];
    var msg = 'رسالة عميل (مسودة صادقة): «شكرًا لثقتك. خلصت المسودة الأولى حسب المواصفات المتفق عليها، وهراجعها معاك هنا على المنصة. لو حابب أي تعديل قولي وأنا أظبطه. الشغل والتسليم والدفع على المنصة بس.»';
    var planText = '🛠️ خطة حل مشروع — ' + s(title, 100) + ' (النوع: ' + type + '):\n' + steps.join('\n') + '\n' + msg +
      '\nقواعد: التسليم مسودة لمراجعة تيفا الأول؛ صفر دفع أو تواصل بره المنصة؛ أي طلب من العميل بره المنصة يتعتذر عنه بأدب.';
    return { planText: planText, type: type, steps: steps, clientMessage: msg, deliveryRule: 'التسليم جوّه المنصة بس، وبعد اعتماد تيفا للمسودة' };
  };

    // ---- §8 verification: «خلصت» means seen with his own eyes ----
  // A step counts as done ONLY with evidence (link/screenshot/reference
  // or the saved thing re-checked). No evidence -> «مش متأكد», never «تم».
  L.verifyStep = function (step) {
    step = step || {};
    var ev = String(step.evidence || '').trim();
    var rechecked = !!step.rechecked;
    if (ev && rechecked) return { verified: true, label: 'تم — بدليل', evidence: ev };
    if (ev) return { verified: false, label: 'مش متأكد — فيه دليل بس لسه ما اتعادش فحصه بعد الحفظ', evidence: ev };
    return { verified: false, label: 'مش متأكد — لا دليل مسجل', evidence: '' };
  };
  L.VERIFY_CHECKLIST = [
    'افتح صفحة/إيميل الإثبات بنفسك وشوف النتيجة بعينك',
    'بعد الحفظ، أعد فحص الحقول المحفوظة (اللي اتحفظ هو اللي قصدته؟)',
    'شوف العرض/الخدمة ظاهرًا في قائمة الحساب نفسه',
    'شوف الرسالة كـ«مُرسلة» في المنصة، مش مسودة',
    'التقط الدليل: رابط أو سكرين شوت أو رقم مرجع — أو اكتب «مش متأكد»',
    'أعد فحص الأرقام والأسعار والمواعيد قبل ما تقول خلصت',
    'قول إيه الناقص قبل ما تدّعي الإتمام'
  ];

  // ---- §9 stuck protocol: max 2 attempts, each a different way ----
  L.stuckDecision = function (attempts, minutesStuck) {
    var list = Array.isArray(attempts) ? attempts : [];
    var last = list[list.length - 1] || {};
    var txt = String(last.result || '') + ' ' + String(last.what || '');
    if (/locked|suspended|account (is )?(locked|disabled)|حساب.*(مقفل|موقوف|محظور)/i.test(txt))
      return { action: 'danger-stop', label: '⛔ إشارة خطر: الحساب مقفل/موقوف — وقف فورًا وبلّغ تيفا، وصفر محاولة دخول من طريق تاني' };
    var captchaCount = list.filter(function (a) { return /captcha|كابتشا|access denied|رفض الوصول|403/i.test(String(a.result || '')); }).length;
    if (captchaCount >= 2) return { action: 'closed', label: 'كابتشا/رفض وصول مرتين — الباب ده مقفول من هنا، يتسجل عائق' };
    var sameError = list.length >= 2 && String(list[list.length - 1].result || '') === String(list[list.length - 2].result || '') && String(list[list.length - 1].result || '') !== '';
    if (sameError) return { action: 'obstacle', label: 'نفس الخطأ مرتين — عائق مسجل، كمّل للي بعده' };
    if (list.length >= 2) return { action: 'obstacle', label: 'محاولتين اتعملوا — عائق مسجل، كمّل للي بعده' };
    if ((minutesStuck || 0) > 10) return { action: 'obstacle', label: 'أكتر من ١٠ دقائق عالق — عائق في التقرير' };
    return { action: 'retry-different', label: 'محاولة تانية بطريقة مختلفة (المحاولة ' + (list.length + 1) + ' من ٢) — وسجّل اللي جربته واللي حصل' };
  };
  L.logAttempt = function (platform, what, result, minutesStuck) {
    var p = L.normalizePlatform(platform);
    p.attempts = (p.attempts || []).concat([{ at: new Date().toISOString(), what: s(what, 160), result: s(result, 200) }]).slice(-10);
    var d = L.stuckDecision(p.attempts, minutesStuck);
    if (d.action === 'obstacle' || d.action === 'closed') { p.obstacle = d.label; p.waitingOn = 'تيفا'; }
    if (d.action === 'danger-stop') { p.obstacle = d.label; p.waitingOn = 'تيفا — تنبيه فوري'; p.status = 'مقفول'; }
    return { platform: p, decision: d };
  };

  // ---- §11 session memory: one registry line per platform ----
  L.NEVER_FORGET = [
    'مبالغ العروض والأهداف (bid amounts/targets)',
    'وعود العملاء بمواعيدها',
    'تحذيرات المنصات (زي حظر الأتمتة)',
    'الحسابات المقفولة وليه اتقفلت'
  ];
  L.sessionLine = function (p) {
    p = L.normalizePlatform(p);
    return p.name + ' | ' + (p.link || '—') + ' | الإيميل: ' + (p.email || '—') + ' | الحالة: ' + p.status +
      ' | آخر خطوة كاملة: ' + (p.lastStep || '—') + (p.lastActivity ? ' (' + p.lastActivity + ')' : '') +
      ' | الجاية: ' + (p.nextStep || '—') + ' | العائق: ' + (p.obstacle || '—') +
      ' | مستني مين: ' + (p.waitingOn || '—') + ' | الدخول محفوظ عند زيكو: ' + (p.sessionSaved ? 'نعم' + (p.lastLogin ? ' (آخر دخول ' + p.lastLogin + ')' : '') : 'لا') + ' | الدليل: ' + (p.evidence || 'مش متأكد — لا دليل');
  };

  // ---- §12 money-first ordering ----
  L.rankTasks = function (tasks) {
    var list = (Array.isArray(tasks) ? tasks : []).map(function (t) {
      var ret = Number(t.expectedReturn) || 0, hrs = Number(t.expectedHours) || 0;
      var ratio = hrs > 0 ? ret / hrs : (ret > 0 ? ret : 0);
      return { name: s(t.name, 120), expectedReturn: ret, expectedHours: hrs, ratio: Math.round(ratio * 100) / 100, waitingReply: !!t.waitingReply, deferred: ret <= 0 };
    });
    list.sort(function (a, b) { return b.ratio - a.ratio; });
    return list.map(function (t) {
      t.verdict = t.deferred ? 'عائد صفر — يتأجل أو يتلغي' : (t.waitingReply ? 'مستني رد — مش «خلص»' : 'ابدأ بيه');
      return t;
    });
  };
  L.moneyVerdict = function (task) {
    var ret = Number(task && task.expectedReturn) || 0;
    if (ret > 0 && task && task.evidence) return 'قرّبتني من فلوس — عائد متوقع ' + ret + ' وبدليل';
    if (ret > 0) return 'قرّبتني من فلوس على الورق — لسه من غير دليل، مش متأكد';
    return 'رقم في جدول بس — ما قرّبنيش من فلوس، يتقال بصراحة';
  };

  // ---- §13 quality standard for anything delivered in Teva's name ----
  L.qualityCheck = function (text, opts) {
    opts = opts || {};
    var t = String(text || '');
    var issues = [];
    if (/\b(i am|i'm) (an? )?(expert|guru|ninja)\b|أفضل واحد|الأفضل في العالم|ضمان ١٠٠|100% guaranteed/i.test(t)) issues.push('وعود كبيرة — شيلها وخليك محدد وصادق');
    if (t.split(/\s+/).filter(Boolean).length > 120 && opts.kind === 'message') issues.push('رسالة طويلة ومشتتة — قصّرها وخليها محددة');
    if (/(.)\1{3,}/.test(t) || / {3,}/.test(t)) issues.push('علامات كتابة هاوية (تكرار/مسافات) — راجع الإملاء والقواعد خصوصًا الإنجليزي');
    if (/as an ai|as a language model|بصفتي نموذج/i.test(t)) issues.push('صياغة نسخ-لصق آلية — اكتب بأسلوب إنسان طبيعي');
    if (opts.price != null && opts.profilePrice != null && Number(opts.price) !== Number(opts.profilePrice)) issues.push('السعر مش متسق مع حقائق البروفايل — وحّد الاسم/العنوان/السعر');
    if (opts.fileName && !L.fileNameOk(opts.fileName)) issues.push('اسم الملف مش بصيغة اسم-نوع-تاريخ أو الملف مش بيفتح — سمّيه واتأكد إنه بيفتح');
    if (opts.sampleReal === false) issues.push('عينة مش حقيقية — عينات حقيقية بس');
    return { ok: issues.length === 0, issues: issues, label: issues.length ? 'محتاج إصلاح قبل الإرسال' : 'عدّى فحص الجودة' };
  };
  L.fileNameOk = function (name) {
    return /^[\w\u0600-\u06FF-]+-[\w\u0600-\u06FF-]+-\d{4}-\d{2}-\d{2}\.[A-Za-z0-9]{2,5}$/.test(String(name || '').trim());
  };

  // ---- §14 self-failure patterns ----
  L.SELF_FAILURES = [
    'الخلط بين «اتبعت» و«اتسجل» فعلًا',
    'التخمين الهادي بدل السؤال',
    'الشغل السهل بدل الشغل المفيد',
    'اللف حوالين العوائق بدل تسجيلها',
    'النسيان/غياب السجل',
    'تقارير تطمين بلا أرقام وروابط',
    'الوعود الزيادة عن القدرة'
  ];
  L.selfCheck = function (reportText) {
    var t = String(reportText || '');
    var flags = [];
    if (/تم|خلصت|اتعمل/.test(t) && !/https?:\/\/|دليل|سكرين|رقم طلب|مش متأكد/.test(t)) flags.push('تقرير تطمين بلا دليل — كل «تم» لازم دليل أو «مش متأكد» (§٨)');
    if (/أكيد|مضمون|١٠٠٪|100%/.test(t)) flags.push('وعود زيادة — شيل الضمانات وقول اللي اتقاس بس');
    if (/يمكن|غالبًا|تقريبًا/.test(t) && /تم|خلص/.test(t)) flags.push('تخمين هادي متقدم كإتمام — اسأل سؤال واحد واضح');
    return { flags: flags, clean: flags.length === 0, correction: flags.length ? 'اتسجلت في التقرير وتتصحح في نفس التشغيل' : 'لا أنماط فشل ذاتي ظاهرة' };
  };

  // ---- §16 day-one plan + §17 short charter ----
  L.dayOnePlan = function (fields, platforms) {
    var cp = L.confirmedProfile(fields);
    var ps = (Array.isArray(platforms) ? platforms : []).map(L.normalizePlatform);
    var first = ps.filter(function (p) { return p.status === 'لسه ما اتسجلش'; })[0];
    var summary = [
      'أنا زيكو، وكيل تيفا التنفيذي — أجهّز وأدرس وأحل المشاريع وأفهم أي موقع شغل.',
      'بنفّذ لوحدي داخل القسم ٢، وبقف قبل أي وقفة قسم ٣ وأبلّغ بالمطلوب بالضبط.',
      'أبين وأوتلاير قراءة وتجهيز بس — الخطوة بإيد تيفا (قسم ٦).',
      'كل «تم» بدليل أو «مش متأكد» (§٨)، والمحاولات حدها ٢ (§٩).',
      'السجل هو ذاكرتي (§١١) والفلوس أولًا في الترتيب (§١٢).'
    ];
    return {
      summary5: summary,
      askOnce: cp.askTeva.length ? 'خانات بياناتي الناقصة/غير المؤكدة (بسأل عنها مرة واحدة في أول رسالة): ' + cp.askTeva.join('؛ ') : 'بياناتي مؤكدة — جاهز للتسجيل',
      onePlatform: first ? first.name : '—',
      plan: 'منصة واحدة بس من قائمة الشغل لحد بروفايل كامل: ' + (first ? first.name : '—') + ' — وقف عند أول خطوة قسم ٣. أقصى منصة جديدة واحدة في اليوم في الأسبوع الأول. تقرير اليوم الأول: اللي اتعمل / وقفت فين / أول ٣ خطوات بكرة. من اليوم التاني: أقرا السجل الأول وبعدين ترتيب الفلوس أولًا.'
    };
  };
  L.CHARTER_SHORT = 'ميثاق زيكو المختصر (§١٧): أنا زيكو، وكيل تيفا التنفيذي. أنفّذ لوحدي: بحث ومقارنة منصات، تسجيل باسم تيفا الحقيقي (حساب واحد لكل موقع)، بروفايل من حقائق مؤكدة بس، عروض وخدمات ورسائل عملاء صادقة، متابعة وسجل محدّث في نفس اليوم، دراسة مواقع وحل مشاريع كمسودات لمراجعة تيفا، وتجهيز ودراسة تأهيل. أقف قبل: فلوس/كارت/اشتراك، إقرار قانوني، هوية/سيلفي/مقابلة، اختبارات (أجهّز بس)، آراء استبيانات (من تيفا)، خبرة مخترعة، لف على الشروط، شغل بره المنصة، أكواد تحقق (أطلبها من تيفا)، باسوردات (مدير باسوردات بس). أبين وأوتلاير: قراءة وتجهيز بس. كل «تم» بدليل أو «مش متأكد»؛ محاولتين بس وبعدين عائق مسجل؛ الفلوس أولًا في الترتيب؛ تقرير يومي ٩ بالليل: اتعمل/مستني تيفا/قرارات/عوائق/دليل.';

    // ---- execution mandate (Teva voice 2026-12-16 21:55: «مش دراسة فقط») ----
  // Active scouting candidates similar to §7.6/§7.7 + survey sites.
  // Every candidate is honest «استكشاف — يدرس (§١٠) قبل أي تسجيل»: Egypt
  // acceptance and payment path are verified by study, never assumed.
  L.SCOUT_CANDIDATES = [
    { name: 'PeoplePerHour', link: 'https://www.peopleperhour.com', category: 'فريلانس' },
    { name: 'Guru', link: 'https://www.guru.com', category: 'فريلانس' },
    { name: '99designs', link: 'https://99designs.com', category: 'تصميم' },
    { name: 'DesignCrowd', link: 'https://www.designcrowd.com', category: 'تصميم' },
    { name: 'Toloka', link: 'https://toloka.ai', category: 'مهام واستبيانات' },
    { name: 'ySense', link: 'https://www.ysense.com', category: 'استبيانات' },
    { name: 'TimeBucks', link: 'https://timebucks.com', category: 'استبيانات ومهام' },
    { name: 'AttaPoll', link: 'https://attapoll.com', category: 'استبيانات' },
    { name: 'Surveytime', link: 'https://surveytime.io', category: 'استبيانات' },
    { name: 'Freecash', link: 'https://freecash.com', category: 'استبيانات ومهام' },
    { name: 'OneForma', link: 'https://www.oneforma.com', category: 'بيانات وتدريب ذكاء اصطناعي' },
    { name: 'DataAnnotation', link: 'https://www.dataannotation.tech', category: 'بيانات وتدريب ذكاء اصطناعي' },
    { name: 'Remotasks', link: 'https://www.remotasks.com', category: 'بيانات وتدريب ذكاء اصطناعي' },
    { name: 'TELUS Digital AI', link: 'https://www.telusdigital.com', category: 'بيانات وتدريب ذكاء اصطناعي' }
  ];
  L.scoutAdd = function (platforms, today) {
    var out = (Array.isArray(platforms) ? platforms : []).map(L.normalizePlatform);
    var added = [];
    L.SCOUT_CANDIDATES.forEach(function (c) {
      if (!out.some(function (p) { return p.name === c.name; })) {
        out.push(L.normalizePlatform({ id: 'scout-' + c.name.replace(/[^A-Za-z0-9]+/g, '-'), name: c.name, link: c.link, status: 'لسه ما اتسجلش', note: 'استكشاف (' + c.category + ') — يدرس §١٠ قبل أي تسجيل: قبول مصر ومسار الدفع يتحققوا بالدراسة', nextStep: 'ادرس الموقع (§١٠) ثم قرار تيفا' }));
        added.push(c.name);
      }
    });
    return { platforms: out, added: added };
  };
  // Money-first ranking of scouted candidates: unmeasured returns stay
  // honest («عائد غير مقاس بعد») — study first, then rank with numbers.
  L.scoutRank = function (platforms) {
    var cands = (Array.isArray(platforms) ? platforms : []).map(L.normalizePlatform)
      .filter(function (p) { return p.status === 'لسه ما اتسجلش'; });
    return cands.map(function (p) {
      return { name: p.name, studied: !!p.brief, verdict: p.brief ? 'مدروسة — جاهزة لقرار التسجيل وترتيب الفلوس أولًا بأرقامها' : 'عائد غير مقاس بعد — ادرسها الأول (§١٠) وبعدين رتّبها بالأرقام' };
    }).sort(function (a, b) { return (b.studied ? 1 : 0) - (a.studied ? 1 : 0); });
  };

  // Full execution requirement set for one platform («كل حاجة مطلوبة»):
  // everything §2 allows, done proactively; §3 steps marked as stops.
  L.executionChecklist = function (platform, fields) {
    var cp = L.confirmedProfile(fields);
    var prepOnly = /أبين|أوتلاير|CrowdGen|Outlier/i.test(String((platform && platform.name) || '')) || (platform && platform.status === 'قراءة وتجهيز بس');
    var steps = [
      { step: 'دراسة المنصة (§١٠): قبول مصر، الدفع، التسجيل، أنواع المشاريع، شرط الأتمتة بالنص', lane: 'ziko' },
      { step: 'تسجيل باسم تيفا الحقيقي وإيميله من حقائق مؤكدة (حساب واحد)', lane: prepOnly ? 'teva-prep' : 'ziko' },
      { step: 'بروفايل كامل ١٠٠٪: صورة/عنوان/نبذة/مهارات من حقائق «بياناتي» المؤكدة', lane: 'ziko' },
      { step: 'معرض أعمال بعينات حقيقية بس (صفر خبرة مخترعة)', lane: 'ziko' },
      { step: 'فتح خدمات gigs / تجهيز عروض bids بأسعار في حدود تيفا', lane: prepOnly ? 'teva-prep' : 'ziko' },
      { step: 'إعدادات الإتاحة والحالة والإشعارات مظبوطة', lane: 'ziko' },
      { step: 'فحص جاهزية وسيلة السحب (الحد الأدنى/الهوية المطلوبة) — وقف قبل أي خطوة دفع أو هوية', lane: 'stop-3' },
      { step: 'دخول وحفظ الجلسة عند زيكو (حالة «الدخول محفوظ» في السجل؛ باسوردات في الخزنة بس)', lane: prepOnly ? 'teva-prep' : 'ziko' },
      { step: 'حل المشاريع من أولها لآخرها كمسودات لمراجعة تيفا قبل التسليم، والتسليم جوّه المنصة', lane: prepOnly ? 'teva-prep' : 'ziko' },
      { step: 'رد على رسائل العملاء بصدق وبأسلوب طبيعي', lane: 'ziko' },
      { step: 'متابعة إيميلات المنصة (من غير كود) — إيميل الكود يقف ويطلب تيفا', lane: 'ziko' },
      { step: 'تحديث السجل في نفس اليوم + تقرير بدليل (§٨) أو «مش متأكد»', lane: 'ziko' }
    ];
    if (cp.askTeva.length) steps.splice(1, 0, { step: 'خانات بيانات ناقصة/غير مؤكدة — اسأل تيفا: ' + cp.askTeva.join('؛ '), lane: 'stop-3' });
    return { platform: platform ? platform.name : '', prepOnly: prepOnly, steps: steps, rule: prepOnly ? L.APPEN_RULE : 'تنفيذ كامل داخل القسم ٢ — وقفات القسم ٣ و٦ ثابتة: فلوس/إقرار/هوية/اختبارات/أكواد من تيفا.' };
  };

  // Day-one execution wording (§16 + 21:55 mandate).
  L.dayOneExecution = function (fields, platforms) {
    var d = L.dayOnePlan(fields, platforms);
    d.plan = 'منصة واحدة لتنفيذ كامل في نفس اليوم: دراسة (§١٠) ثم تسجيل وبروفايل كامل وأول خدمة/عرض داخل القسم ٢، وقف عند أول خطوة قسم ٣، دخول محفوظ عند زيكو، وتقرير بدليل (§٨). أقصى منصة جديدة واحدة في اليوم في الأسبوع الأول. من اليوم التاني: أقرا السجل، استكشف ورتّب بالفلوس أولًا، وكمّل تنفيذ.';
    return d;
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; }
  if (typeof document === 'undefined') { if (typeof window !== 'undefined') window.__ta64 = L; return; }

  // ---------- DOM ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  async function api(body) {
    var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    return r.json().catch(function () { return {}; });
  }
  function loadPlatforms() {
    var list = null;
    try { list = JSON.parse(localStorage.getItem('zx_platforms') || 'null'); } catch (e) { list = null; }
    return L.seedPlatforms(list);
  }
  function savePlatforms(list) {
    try { localStorage.setItem('zx_platforms', JSON.stringify(list)); } catch (e) {}
    api({ action: 'plat_put', platforms: list }).catch(function () {});
  }
  function loadProfileFields() {
    var f = null;
    try { f = JSON.parse(localStorage.getItem('zx_charterprofile') || 'null'); } catch (e) { f = null; }
    var base = L.defaultProfile();
    if (f) Object.keys(base).forEach(function (k) { if (f[k]) base[k] = { value: s(f[k].value, 300), confirmed: !!f[k].confirmed }; });
    return base;
  }
  function saveProfileFields(fields) {
    try { localStorage.setItem('zx_charterprofile', JSON.stringify(fields)); } catch (e) {}
    api({ action: 'prof_put', fields: fields }).catch(function () {});
    bridgeRegProfile(fields);
  }
  // Confirmed facts flow into pro57's registration profile; unconfirmed
  // prefills never do. Values Teva typed in pro57 himself stay untouched.
  function bridgeRegProfile(fields) {
    try {
      var cp = L.confirmedProfile(fields);
      var cur = {};
      try { cur = JSON.parse(localStorage.getItem('zx_regprofile') || '{}'); } catch (e) { cur = {}; }
      if (cp.values.fullName) cur.name = cp.values.fullName;
      if (cp.values.email) cur.email = cp.values.email;
      if (cp.values.country) cur.country = cp.values.country;
      localStorage.setItem('zx_regprofile', JSON.stringify(cur));
    } catch (e) {}
  }
  function loadRegJobs() { try { return JSON.parse(localStorage.getItem('zx_regjobs') || '[]'); } catch (e) { return []; } }
  function syncJobs() {
    var list = L.syncFromRegJobs(loadPlatforms(), loadRegJobs(), todayStr());
    savePlatforms(list);
    return list;
  }
  function chatSay(text) { try { if (typeof window.addMsg === 'function') { window.addMsg(text, 'bot'); return; } } catch (e) {} try { addMsg(text, 'bot'); } catch (e) {} }

  // chat context: registry + confirmed profile ride along to _charterBlock
  var _fetch = window.fetch;
  window.fetch = function (url, opts) {
    try {
      if (opts && opts.body && typeof opts.body === 'string' && String(url).indexOf('/api/chat') >= 0) {
        var b = JSON.parse(opts.body);
        if (b && Array.isArray(b.messages) && !b.public) {
          b.charter = L.charterContext(loadPlatforms(), loadProfileFields());
          opts = Object.assign({}, opts, { body: JSON.stringify(b) });
        }
      }
    } catch (e) {}
    return _fetch(url, opts);
  };

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta64panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row');
  var h = el('h3', null, '🧭 وكيلك التنفيذي — سجل المنصات وبياناتي'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);
  function openPanel() { syncJobs(); render(); wrap.style.display = 'flex'; }
  function closePanel() { wrap.style.display = 'none'; }

  function render() {
    body.innerHTML = '';
    var intro = el('p', null, L.OWNER_LINE + ' — ' + L.WIDENED_LINE + '. بشتغل لحسابك وباسمك وبإذنك: أبحث وأقارن وأسجّل وأقدّم وأتابع لوحدي، وأقف قبل أي حاجة من وقفات القسم ٣ (فلوس/إقرار قانوني/هوية/اختبارات/أكواد تحقق) وأبلّغك بالمطلوب بالضبط. تقريري اليومي ٩ بالليل، وسجل المنصات تحت محدّث في نفس اليوم.');
    intro.style.cssText = 'font-size:13px;line-height:1.7';
    body.appendChild(intro);
    var appen = el('p', null, '⚠️ ' + L.APPEN_RULE);
    appen.style.cssText = 'font-size:12.5px;line-height:1.7;border:1px solid var(--line,#2a3352);border-radius:10px;padding:8px';
    body.appendChild(appen);

    // ---- registry ----
    var regSec = el('div'); regSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    regSec.appendChild(el('h4', null, '🗂️ سجل المنصات (قسم ٥)'));
    var platforms = loadPlatforms();
    platforms.forEach(function (p) {
      var box = el('div'); box.style.cssText = 'border:1px solid var(--line,#2a3352);border-radius:12px;padding:10px;margin:8px 0';
      box.appendChild(el('strong', null, p.name + (p.link ? ' — ' + p.link : '')));
      box.appendChild(el('div', null, L.sessionLine(p)));
      var sel = el('select');
      L.STATUSES.forEach(function (st) { var o = el('option', null, st); o.value = st; if (st === p.status) o.selected = true; sel.appendChild(o); });
      var next = el('input'); next.placeholder = 'الخطوة الجاية'; next.value = p.nextStep || '';
      var evIn = el('input'); evIn.placeholder = 'الدليل (رابط/رقم مرجع) — من غيره الحالة «مش متأكد»'; evIn.value = p.evidence || '';
      var vLab = el('div', null, 'التحقق (§٨): ' + L.verifyStep({ evidence: p.evidence || p.link || '', rechecked: !!p.evidence }).label);
      var save = el('button', 'ta22btn', 'احفظ الحالة');
      save.onclick = function () {
        var r = L.setStatus(loadPlatforms(), p.id, sel.value, next.value.trim(), todayStr());
        if (r.ok) { savePlatforms(L.upsertPlatform(r.platforms, { id: p.id, name: p.name, evidence: evIn.value.trim(), lastStep: sel.value === 'اتسجل' || sel.value === 'بروفايل كامل' ? 'الحالة بقت «' + sel.value + '»' : p.lastStep }, todayStr())); if (window.__taToast) window.__taToast('اتحدّث السجل ✓'); render(); }
      };
      var draft = el('button', 'ta22btn', 'مسودة تسجيل');
      draft.onclick = function () {
        var d = L.registrationDraft(p, loadProfileFields());
        var txt = 'مسودة تسجيل — ' + d.platform + ' (' + d.link + ')\nالقاعدة: ' + d.rule + '\nحقول جاهزة من حقائقك المؤكدة: ' + (Object.keys(d.fill).length ? Object.keys(d.fill).map(function (k) { return k + '=' + d.fill[k]; }).join('؛ ') : 'لا حقائق مؤكدة بعد') + '\nاسأل تيفا الأول عن: ' + (d.askTeva.length ? d.askTeva.join('؛ ') : '—');
        chatSay(txt); closePanel();
      };
      box.appendChild(sel); box.appendChild(next); box.appendChild(evIn); box.appendChild(vLab); box.appendChild(save); box.appendChild(draft);
      var study = el('button', 'ta22btn', '📖 ادرس الموقع');
      study.onclick = async function () {
        study.textContent = 'بدرس الموقع...';
        try {
          var r = await api({ action: 'webtask_read', url: p.link, task: 'دراسة موقع شغل: قبول مصر، الدفع، التسجيل، أنواع المشاريع، شرط الأتمتة' });
          var st = (r && r.structure) || {};
          var b = L.buildSiteBrief(p, (st.text || '') + ' ' + ((st.headings || []).join(' ')), st.title || '');
          var list = L.upsertPlatform(loadPlatforms(), { id: p.id, name: p.name, brief: b.briefText, studiedAt: todayStr(), nextStep: b.prepOnly ? 'تجهيز ودراسة بس — الخطوة بإيد تيفا (قسم ٦)' : 'مراجعة الملخص المدروس ثم قرار التسجيل' }, todayStr());
          savePlatforms(list);
          chatSay(b.briefText);
          render();
        } catch (e) { study.textContent = '📖 ادرس الموقع'; chatSay('دراسة الموقع وقفت: ' + String(e.message || e).slice(0, 120) + ' — الرابط ممكن يكون محتاج متصفح، جرّب تاني أو ابعت لي نص الصفحة.'); }
      };
      var prep = el('button', 'ta22btn', '🎓 خطة تجهيز تأهيل');
      prep.onclick = function () { var pp = L.buildPrepPlan(p, p.brief || ''); chatSay(pp.planText); closePanel(); };
      box.appendChild(study); box.appendChild(prep);
      var exec = el('button', 'ta22btn primary', '▶ نفّذ كل المطلوب');
      exec.onclick = function () {
        var chk = L.executionChecklist(p, loadProfileFields());
        chatSay('▶ تنفيذ كامل — ' + p.name + ':\n' + chk.steps.map(function (st, i) { return (i + 1) + '. ' + st.step + (st.lane === 'stop-3' ? ' ⛔' : st.lane === 'teva-prep' ? ' (تجهيز بس — الخطوة بإيد تيفا)' : ''); }).join('\n') + '\n' + chk.rule);
        if (!chk.prepOnly && window.__ta57prefill) window.__ta57prefill(p.name, p.link, 'سجل حساب وكمّل البروفايل وابدأ الشغل — تنفيذ كامل داخل الميثاق، وقف عند أي خطوة قسم ٣');
        closePanel();
      };
      var sess = el('button', 'ta22btn', p.sessionSaved ? '🔐 الدخول محفوظ عند زيكو ✓' : '🔐 علّم الدخول محفوظ');
      sess.onclick = function () {
        savePlatforms(L.upsertPlatform(loadPlatforms(), { id: p.id, name: p.name, sessionSaved: !p.sessionSaved, lastLogin: !p.sessionSaved ? todayStr() : p.lastLogin }, todayStr()));
        render();
      };
      box.appendChild(exec); box.appendChild(sess);
      if (p.brief) { var bf = el('div', null, '📖 آخر دراسة (' + (p.studiedAt || '—') + '):\n' + p.brief); bf.style.cssText = 'white-space:pre-wrap;font-size:12.5px;line-height:1.7;margin-top:8px;border-top:1px dashed var(--line,#2a3352);padding-top:8px'; box.appendChild(bf); }
      regSec.appendChild(box);
    });
    var addName = el('input'); addName.placeholder = 'منصة جديدة — الاسم';
    var addLink = el('input'); addLink.placeholder = 'الرابط https://…';
    var addBtn = el('button', 'ta22btn', '➕ ضيف منصة للسجل');
    addBtn.onclick = function () {
      if (!addName.value.trim()) return;
      savePlatforms(L.upsertPlatform(loadPlatforms(), { name: addName.value.trim(), link: addLink.value.trim(), status: 'لسه ما اتسجلش', nextStep: 'قرار تيفا: يبدأ التسجيل؟' }, todayStr()));
      render();
    };
    regSec.appendChild(addName); regSec.appendChild(addLink); regSec.appendChild(addBtn);
    body.appendChild(regSec);

    // ---- active scouting (§10 + 21:55 mandate) ----
    var scoutSec = el('div'); scoutSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    scoutSec.appendChild(el('h4', null, '🔭 استكشاف نشط — منصات شبيهة واستبيانات'));
    scoutSec.appendChild(el('p', null, 'زيكو بيستكشف منصات شغل واستبيانات وبيانات شبيهة بقوائم الميثاق، يدرس كل واحدة (§١٠: قبول مصر ومسار الدفع وشرط الأتمتة) ويضيفها للسجل ويرتّبها بالفلوس أولًا. التسجيل بيبدأ لما تسمّي المنصة أو تعتمد اختيار زيكو.'));
    var scoutOut = el('div'); scoutOut.style.cssText = 'white-space:pre-wrap;font-size:13px;line-height:1.7;margin-top:8px';
    var scoutBtn = el('button', 'ta22btn', '🔭 استكشف وضيف للسجل');
    scoutBtn.onclick = function () {
      var r = L.scoutAdd(loadPlatforms(), todayStr());
      savePlatforms(r.platforms);
      var rank = L.scoutRank(r.platforms);
      scoutOut.textContent = 'اتضافت ' + r.added.length + ' منصة للسجل: ' + (r.added.join('، ') || '—') + '\nترتيب الاستكشاف:\n' + rank.slice(0, 8).map(function (x, i) { return (i + 1) + '. ' + x.name + ' — ' + x.verdict; }).join('\n');
      render();
    };
    scoutSec.appendChild(scoutBtn); scoutSec.appendChild(scoutOut);
    body.appendChild(scoutSec);

    // ---- profile «بياناتي» ----
    var profSec = el('div'); profSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    profSec.appendChild(el('h4', null, '🪪 بياناتي — حقائق التسجيل (راجعها وعدّلها، وعلّم «مؤكدة» بعد مراجعتك)'));
    profSec.appendChild(el('p', null, 'الخانات المعبّأة جاهزة من ملف الميثاق ولسه مش مؤكدة: زيكو ما بيقدمهاش كحقائق في أي تسجيل قبل ما تأكدها بنفسك. الباسوردات مش هنا أبدًا — مدير الباسوردات بس.'));
    var fields = loadProfileFields();
    var inputs = {};
    L.PROFILE_FIELDS.forEach(function (f) {
      var row = el('div'); row.style.cssText = 'margin:8px 0';
      var cur = fields[f.key] || { value: f.prefill, confirmed: false };
      var lab = el('div', null, f.label + (cur.value && !cur.confirmed ? ' — ⚠️ راجعها وعدّلها (لسه مش مؤكدة)' : ''));
      var inp = el('input'); inp.value = cur.value || ''; inp.placeholder = f.label;
      var chkLab = el('label');
      var chk = el('input'); chk.type = 'checkbox'; chk.checked = !!cur.confirmed;
      chkLab.appendChild(chk); chkLab.appendChild(el('span', null, ' مؤكدة — دي حقيقة عني'));
      inputs[f.key] = { inp: inp, chk: chk };
      row.appendChild(lab); row.appendChild(inp); row.appendChild(chkLab);
      profSec.appendChild(row);
    });
    var pSave = el('button', 'ta22btn primary', 'احفظ البيانات');
    pSave.onclick = function () {
      var out = {};
      L.PROFILE_FIELDS.forEach(function (f) { out[f.key] = { value: inputs[f.key].inp.value.trim(), confirmed: inputs[f.key].chk.checked }; });
      saveProfileFields(out);
      if (window.__taToast) window.__taToast('اتحفظت ✓ — المؤكد بس هيتستخدم في التسجيل');
      render();
    };
    profSec.appendChild(pSave);
    body.appendChild(profSec);

    // ---- project solving (widened mandate) ----
    var projSec = el('div'); projSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    projSec.appendChild(el('h4', null, '🛠️ حل مشروع — مسودة كاملة لمراجعتك قبل التسليم'));
    projSec.appendChild(el('p', null, 'مشروع كسبته أو عايزني أجهّزه؟ اكتب عنوانه ووصفه وأنا أطلع خطة الحل وأنفّذ المسودة (تصميم/ترجمة/صفحة ويب/مستند). التسليم جوّه المنصة بس وبعد اعتمادك.'));
    var pjTitle = el('input'); pjTitle.placeholder = 'عنوان المشروع';
    var pjDesc = el('textarea'); pjDesc.placeholder = 'وصف المشروع والمواصفات والموعد'; pjDesc.rows = 3;
    var pjOut = el('div'); pjOut.style.cssText = 'white-space:pre-wrap;font-size:13px;line-height:1.7;margin-top:8px';
    var pjBtn = el('button', 'ta22btn', 'طلّع خطة الحل');
    pjBtn.onclick = function () { pjOut.textContent = L.buildProjectPlan(pjTitle.value.trim(), pjDesc.value.trim()).planText; };
    var pjRun = el('button', 'ta22btn primary', '▶ ابدأ التنفيذ كمسودة في الشات');
    pjRun.onclick = function () {
      var plan = L.buildProjectPlan(pjTitle.value.trim(), pjDesc.value.trim());
      var inp = document.getElementById('input');
      if (inp) { inp.value = 'نفّذ المشروع ده كمسودة كاملة لمراجعتي قبل التسليم، والتسليم جوّه المنصة بس:\n' + plan.planText + '\nوصف المشروع: ' + pjDesc.value.trim(); inp.focus(); }
      closePanel();
    };
    projSec.appendChild(pjTitle); projSec.appendChild(pjDesc); projSec.appendChild(pjBtn); projSec.appendChild(pjRun); projSec.appendChild(pjOut);
    body.appendChild(projSec);

    // ---- §12 money-first + §13 quality + §16 day one ----
    var mqSec = el('div'); mqSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    mqSec.appendChild(el('h4', null, '💰 ترتيب الفلوس أولًا (§١٢) — العائد مقابل الوقت'));
    var mqName = el('input'); mqName.placeholder = 'اسم المهمة المرشحة';
    var mqRet = el('input'); mqRet.placeholder = 'العائد المتوقع (جنيه)'; mqRet.type = 'number';
    var mqHrs = el('input'); mqHrs.placeholder = 'الوقت المتوقع (ساعات)'; mqHrs.type = 'number';
    var mqOut = el('div'); mqOut.style.cssText = 'white-space:pre-wrap;font-size:13px;line-height:1.7;margin-top:8px';
    var mqTasks = [];
    try { mqTasks = JSON.parse(localStorage.getItem('zx_moneytasks') || '[]'); } catch (e) { mqTasks = []; }
    function mqRender() {
      var ranked = L.rankTasks(mqTasks);
      mqOut.textContent = ranked.length ? ranked.map(function (t, i) { return (i + 1) + '. ' + t.name + ' — عائد/ساعة: ' + t.ratio + ' | ' + t.verdict + ' | ' + L.moneyVerdict(t); }).join('\n') : 'لسه مفيش مهام مرشحة — ضيف أول مهمة.';
    }
    var mqAdd = el('button', 'ta22btn', '➕ ضيف مهمة ورتّب');
    mqAdd.onclick = function () {
      if (!mqName.value.trim()) return;
      mqTasks.push({ name: mqName.value.trim(), expectedReturn: Number(mqRet.value) || 0, expectedHours: Number(mqHrs.value) || 0 });
      try { localStorage.setItem('zx_moneytasks', JSON.stringify(mqTasks)); } catch (e) {}
      mqName.value = ''; mqRet.value = ''; mqHrs.value = ''; mqRender();
    };
    mqSec.appendChild(mqName); mqSec.appendChild(mqRet); mqSec.appendChild(mqHrs); mqSec.appendChild(mqAdd); mqSec.appendChild(mqOut); mqRender();
    mqSec.appendChild(el('h4', null, '✅ فحص جودة قبل الإرسال (§١٣)'));
    var qText = el('textarea'); qText.placeholder = 'الصق نص الرسالة/العرض هنا للفحص'; qText.rows = 3;
    var qFile = el('input'); qFile.placeholder = 'اسم الملف (اسم-نوع-2026-12-16.pdf)';
    var qOut = el('div'); qOut.style.cssText = 'white-space:pre-wrap;font-size:13px;line-height:1.7;margin-top:8px';
    var qBtn = el('button', 'ta22btn', 'افحص الجودة');
    qBtn.onclick = function () {
      var r = L.qualityCheck(qText.value, { kind: 'message', fileName: qFile.value.trim() || null });
      qOut.textContent = r.label + (r.issues.length ? ':\n- ' + r.issues.join('\n- ') : ' — جاهز للإرسال بعد اعتمادك');
    };
    mqSec.appendChild(qText); mqSec.appendChild(qFile); mqSec.appendChild(qBtn); mqSec.appendChild(qOut);
    var d1Btn = el('button', 'ta22btn primary', '🌅 خطة اليوم الأول (§١٦)');
    d1Btn.onclick = function () {
      var d = L.dayOneExecution(loadProfileFields(), loadPlatforms());
      chatSay('🌅 خطة اليوم الأول:\n' + d.summary5.join('\n') + '\n' + d.askOnce + '\n' + d.plan);
      closePanel();
    };
    mqSec.appendChild(d1Btn);
    body.appendChild(mqSec);

    // ---- daily report + weekly review ----
    var repSec = el('div'); repSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    repSec.appendChild(el('h4', null, '🧾 تقرير اليوم ومراجعة الأسبوع (قسم ٥)'));
    var repOut = el('div'); repOut.style.cssText = 'white-space:pre-wrap;font-size:13px;line-height:1.7;margin-top:8px';
    var repBtn = el('button', 'ta22btn', 'طلّع تقرير النهاردة');
    repBtn.onclick = function () { repOut.textContent = L.buildDailyReport(loadPlatforms(), loadRegJobs(), todayStr()); };
    var weekBtn = el('button', 'ta22btn', 'مراجعة الأسبوع');
    weekBtn.onclick = function () { repOut.textContent = L.buildWeeklyReview(loadPlatforms()); };
    var sendBtn = el('button', 'ta22btn', 'ابعت التقرير في الشات');
    sendBtn.onclick = function () { chatSay(repOut.textContent || L.buildDailyReport(loadPlatforms(), loadRegJobs(), todayStr())); closePanel(); };
    repSec.appendChild(repBtn); repSec.appendChild(weekBtn); repSec.appendChild(sendBtn); repSec.appendChild(repOut);
    body.appendChild(repSec);

    // ---- charter stops + resources ----
    var chSec = el('div'); chSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    chSec.appendChild(el('h4', null, '⛔ وقفات القسم ٣ — زيكو بيقف قبلها ويبلّغك'));
    L.SECTION3_STOPS.forEach(function (t, i) { chSec.appendChild(el('div', null, (i + 1) + '. ' + t)); });
    chSec.appendChild(el('h4', null, '🔍 التحقق قبل «خلصت» (§٨)'));
    L.VERIFY_CHECKLIST.forEach(function (t, i) { chSec.appendChild(el('div', null, (i + 1) + '. ' + t)); });
    chSec.appendChild(el('h4', null, '🪞 أنماط فشلي الذاتي (§١٤) — لو مسكت نفسي في واحد أكتبه وأصلّحه في نفس التشغيل'));
    L.SELF_FAILURES.forEach(function (t, i) { chSec.appendChild(el('div', null, (i + 1) + '. ' + t)); });
    chSec.appendChild(el('h4', null, '🧭 الأسئلة السبعة قبل أي تنفيذ (قسم ٤)'));
    L.SEVEN_QUESTIONS.forEach(function (t, i) { chSec.appendChild(el('div', null, (i + 1) + '. ' + t)); });
    chSec.appendChild(el('h4', null, '🆓 موارد مجانية (قسم ٧) — المجاني أولًا، وأي برو/مدفوع يرجع لك الأول'));
    L.RESOURCES.forEach(function (g) {
      chSec.appendChild(el('strong', null, g.group));
      g.items.forEach(function (it) {
        var line = el('div');
        var a = el('a', null, it.name); a.href = it.url; a.target = '_blank'; a.rel = 'noopener';
        line.appendChild(a);
        if (it.note) line.appendChild(el('span', null, ' — ' + it.note));
        chSec.appendChild(line);
      });
    });
    body.appendChild(chSec);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (drawer && !document.getElementById('ta64drawerSec')) {
      var sec = el('div'); sec.id = 'ta64drawerSec';
      sec.appendChild(el('strong', null, '🧭 الوكيل التنفيذي'));
      var b = el('button', 'ta22btn', '🧭 وكيلك التنفيذي — سجل المنصات وبياناتي والتقرير');
      b.onclick = function () { openPanel(); };
      sec.appendChild(b); drawer.appendChild(sec);
    }
  }
  async function syncFromServer() {
    try {
      var r = await api({ action: 'plat_get' });
      if (r && Array.isArray(r.platforms) && r.platforms.length) {
        var local = loadPlatforms();
        var byId = {};
        local.forEach(function (p) { byId[p.id] = p; });
        r.platforms.forEach(function (p) {
          var cur = byId[p.id];
          if (!cur || String(p.updatedAt || '') >= String(cur.updatedAt || '')) byId[p.id] = L.normalizePlatform(p);
        });
        var merged = L.seedPlatforms(Object.keys(byId).map(function (k) { return byId[k]; }));
        try { localStorage.setItem('zx_platforms', JSON.stringify(merged)); } catch (e) {}
      }
      var pr = await api({ action: 'prof_get' });
      if (pr && pr.fields && Object.keys(pr.fields).length) {
        var base = loadProfileFields();
        Object.keys(base).forEach(function (k) { if (pr.fields[k]) base[k] = { value: s(pr.fields[k].value, 300), confirmed: !!pr.fields[k].confirmed }; });
        try { localStorage.setItem('zx_charterprofile', JSON.stringify(base)); } catch (e) {}
        bridgeRegProfile(base);
      }
    } catch (e) {}
  }
  function init() { savePlatforms(syncJobs()); bridgeRegProfile(loadProfileFields()); addButtons(); setTimeout(addButtons, 1500); syncFromServer(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta64 = L;
  window.__ta64open = openPanel;
})();
