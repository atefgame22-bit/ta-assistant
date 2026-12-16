// ta-pro72-v1 — لوحة «💡 أفكار» (أمرا تيفا 2026-12-17 00:29 و00:31 من لقطات muse.ai/ideas)
// 40 قدرة بضغطة واحدة، كل واحدة مربوطة بتدفق شغال فعليًا (بحث حي/مولدات/صوت نورة وعائشة/حفظ/معالجة فيديو في المتصفح).
// بوابات ثابتة: الحجز والدفع والإلغاء والتقديم الرسمي يقفوا عند كلمة تيفا (§٣)؛ الصحة والفلوس تجهيز ومعلومة بس؛ «تم» بدليل أو «مش متأكد» (§٨).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro72-v1';

  function digits(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); }); }
  function normAr(s) { return digits(String(s || '')).trim().replace(/\s+/g, ' ').replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[.,،!?؟:؛"«»()\-–—\[\]]/g, '').toLowerCase(); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function todayStr() { try { return new Date().toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  L.digits = digits; L.normAr = normAr; L.num = num;

  L.CATS = [
    { id: 'travel', name: '✈️ سفر' }, { id: 'fun', name: '🎲 يومي وترفيه' }, { id: 'life', name: '🏠 حياة' },
    { id: 'money', name: '💰 فلوس' }, { id: 'shop', name: '🛒 تسوق' }, { id: 'prod', name: '⚡ إنتاجية' }, { id: 'channel', name: '🎬 إنتاج بطاطس' }, { id: 'video', name: '🎞️ ستايلات فيديو' }
  ];
  L.IDEAS = [
    { id: 'trip', cat: 'travel', icon: '🧳', name: 'حجوزات رحلتك: طيران وفنادق وسيارات', kind: 'search', gate: 'الحجز والدفع بكلمتك — زيكو يقارن ويجهّز بس', fields: [['from', 'منين؟', 'القاهرة'], ['to', 'رايح فين؟', ''], ['when', 'إمتى؟ (تاريخ/شهر)', '']], q: function (f) { return ['رحلات طيران رخيصة ' + f.from + ' ' + f.to + ' ' + f.when, 'فنادق ' + f.to + ' أسعار وحجز ' + f.when, 'تأجير سيارات ' + f.to + ' أسعار']; } },
    { id: 'flight', cat: 'travel', icon: '✈️', name: 'متابعة رحلتك والتنبيه بأي تغيير', kind: 'track', gate: 'المتابعة من نتائج البحث العامة — التأكيد النهائي من شركة الطيران', fields: [['code', 'رقم الرحلة أو شركة الطيران + الوجهة', ''], ['date', 'التاريخ', '']], q: function (f) { return ['حالة الرحلة ' + f.code + ' ' + f.date + ' flight status']; } },
    { id: 'hotel', cat: 'travel', icon: '🏨', name: 'صفقات فنادق وتفاصيل الحجز', kind: 'search', gate: 'الحجز بكلمتك', fields: [['city', 'المدينة', ''], ['when', 'إمتى؟', ''], ['budget', 'ميزانية الليلة (اختياري)', '']], q: function (f) { return ['أفضل فنادق ' + f.city + ' ' + f.when + ' ' + f.budget, 'عروض فنادق ' + f.city + ' خصومات']; } },
    { id: 'crossword', cat: 'fun', icon: '🧩', name: 'كلمات متقاطعة يومية باهتماماتك', kind: 'gen', fields: [['topic', 'موضوع اليوم', 'سينما مصرية']] },
    { id: 'quiz', cat: 'fun', icon: '❓', name: 'اختبار شخصية يومي (سؤالين)', kind: 'gen', fields: [] },
    { id: 'podcast', cat: 'fun', icon: '🎙️', name: 'بودكاست متكرر من موضوع تختاره', kind: 'tts', fields: [['topic', 'موضوع الحلقة', ''], ['script', 'نص الحلقة (سيبه فاضي وزيكو يكتب مسودة)', '']] },
    { id: 'game', cat: 'fun', icon: '🕹️', name: 'لعبة مصغرة بصورتك (سيلفي = البطل)', kind: 'gen', fields: [['type', 'نوع اللعبة: mole أو runner', 'mole']] },
    { id: 'tour', cat: 'fun', icon: '🪄', name: 'جولة تعريفية بقدرات زيكو', kind: 'tour', fields: [] },
    { id: 'igyear', cat: 'life', icon: '📔', name: 'ملخص سنة إنستجرام', kind: 'paste', gate: 'محتاج بياناتك: الصق كابشنات/منشورات أو ارفع لقطات', fields: [['data', 'الصق منشوراتك وكابشنات السنة هنا', '']] },
    { id: 'car', cat: 'life', icon: '🚗', name: 'فحص استدعاءات وإصلاحات سيارتك', kind: 'search', fields: [['car', 'الماركة والموديل والسنة', '']], q: function (f) { return ['استدعاءات ' + f.car + ' recalls', f.car + ' أعطال شائعة وإصلاح']; } },
    { id: 'room', cat: 'life', icon: '🛋️', name: 'تصميم غرفتك من صورة', kind: 'photo', fields: [['style', 'الستايل اللي تحبه', 'مودرن دافي']] },
    { id: 'triage', cat: 'life', icon: '📥', name: 'فرز البريد: المهم بس', kind: 'paste', gate: 'الصق نصوص الإيميلات — ربط Gmail نفسه بوابة منفصلة', fields: [['mail', 'الصق إيميلاتك هنا (كل إيميل في فقرة)', '']] },
    { id: 'dash', cat: 'life', icon: '📊', name: 'لوحة معلوماتك الشخصية', kind: 'dash', fields: [] },
    { id: 'nearby', cat: 'life', icon: '📍', name: 'موجز الصباح: أماكن وفعاليات وطقس قريب', kind: 'search', fields: [['city', 'مدينتك', 'القاهرة']], q: function (f) { return ['طقس ' + f.city + ' اليوم', 'فعاليات ' + f.city + ' هذا الأسبوع', 'أماكن جديدة افتتحت ' + f.city]; } },
    { id: 'settlements', cat: 'money', icon: '⚖️', name: 'تسويات دعاوى جماعية تستحق تعويض', kind: 'search', gate: 'زيكو يجهّز النموذج — التقديم والإرسال بإيدك', fields: [['what', 'اشتريت إيه؟ (منتج/خدمة)', '']], q: function (f) { return ['تسوية دعوى جماعية ' + f.what + ' class action settlement claim', f.what + ' تعويض مستهلكين مطالبة']; } },
    { id: 'savings', cat: 'money', icon: '💰', name: 'هدف ادخار وتنبيه عند الخروج عن المسار', kind: 'track', fields: [['goal', 'هدفك (جنيه)', ''], ['months', 'في كام شهر؟', ''], ['spend', 'مصروف الشهر ده لحد دلوقتي', '']] },
    { id: 'internet', cat: 'money', icon: '📶', name: 'فاتورة الإنترنت: خطة أفضل وتفاوض', kind: 'search', gate: 'التواصل مع الشركة وتغيير الخطة بكلمتك', fields: [['isp', 'شركتك وخطتك الحالية وسعرها', ''], ['area', 'منطقتك', '']], q: function (f) { return ['أفضل باقات إنترنت منزلي ' + f.area + ' أسعار', 'عروض إنترنت ' + f.isp]; } },
    { id: 'insurance', cat: 'money', icon: '🛡️', name: 'تأمين سيارة: نفس التغطية بسعر أقل', kind: 'search', gate: 'الشراء بكلمتك — زيكو يقارن بس', fields: [['car', 'السيارة والسنة', ''], ['cover', 'تغطيتك الحالية وسعرها', '']], q: function (f) { return ['أسعار تأمين سيارات ' + f.car + ' مصر', 'أرخص تأمين شامل سيارة مصر مقارنة']; } },
    { id: 'pricedrop', cat: 'money', icon: '🏷️', name: 'استرداد فرق السعر عند انخفاضه', kind: 'track', gate: 'المطالبة بإيدك — زيكو يراقب ويجهّز النص', fields: [['item', 'اشتريت إيه ومنين؟', ''], ['paid', 'دفعت كام؟', '']], q: function (f) { return ['سعر ' + f.item + ' اليوم']; } },
    { id: 'card', cat: 'money', icon: '💳', name: 'أفضل بطاقة مكافآت لاستخدامك', kind: 'search', gate: 'زيكو يسألك قبل أي شراء — ما بيستخدمش بطاقتك', fields: [['spend', 'بتصرف أكتر في إيه؟', '']], q: function (f) { return ['أفضل بطاقات مكافآت وكاش باك مصر ' + f.spend]; } },
    { id: 'electric', cat: 'money', icon: '⚡', name: 'تبديل خطة الكهرباء لأفضل صفقة', kind: 'search', fields: [['bill', 'فاتورتك الشهرية التقريبية', ''], ['area', 'منطقتك/شركة التوزيع', '']], q: function (f) { return ['شرائح أسعار الكهرباء مصر ' + f.area, 'توفير فاتورة الكهرباء مصر نصائح رسمية']; } },
    { id: 'subs', cat: 'money', icon: '✂️', name: 'اشتراكات منسية وإلغاؤها', kind: 'paste', gate: 'الإلغاء الفعلي بتأكيدك لكل اشتراك', fields: [['data', 'الصق كشف حساب أو إيميلات اشتراكاتك', '']] },
    { id: 'unclaimed', cat: 'money', icon: '💵', name: 'أموال مستحقة لم تطالب بها', kind: 'search', gate: 'المطالبة الرسمية بإيدك من القنوات الرسمية بس', fields: [['name', 'الاسم/الجهة اللي تدور عليها', '']], q: function (f) { return ['أموال غير مطالب بها مصر بحث رسمي ' + f.name, 'استرداد أموال محولة خاطئة بنك مصر إجراءات']; } },
    { id: 'bestprod', cat: 'shop', icon: '🛒', name: 'أفضل منتج بتقييمات حقيقية', kind: 'search', gate: 'الشراء بكلمتك', fields: [['want', 'عايز تشتري إيه؟ وميزانيتك؟', '']], q: function (f) { return ['أفضل ' + f.want + ' تقييمات ومراجعات', f.want + ' مقارنة أسعار مصر']; } },
    { id: 'compare', cat: 'shop', icon: '⚖️', name: 'مقارنة منتجات جنبًا إلى جنب', kind: 'search', fields: [['a', 'المنتج الأول', ''], ['b', 'المنتج التاني', '']], q: function (f) { return [f.a + ' vs ' + f.b + ' مقارنة مواصفات', f.a + ' سعر مصر', f.b + ' سعر مصر']; } },
    { id: 'market', cat: 'shop', icon: '🏪', name: 'بحث FB Marketplace وتفاوض', kind: 'search', gate: 'زيكو يجهّز رسالة التفاوض — أي التزام أو دفع بتأكيدك', fields: [['want', 'بدور على إيه؟', ''], ['budget', 'ميزانيتك', '']], q: function (f) { return ['Facebook Marketplace مصر ' + f.want + ' ' + f.budget]; } },
    { id: 'style', cat: 'shop', icon: '👕', name: 'ملفك الشخصي للتسوق ودليل إطلالاتك', kind: 'gen', fields: [['likes', 'بتحب تلبس/تشتري إيه؟ ألوانك؟', '']] },
    { id: 'gifts', cat: 'shop', icon: '🎁', name: 'قائمة هدايا لأصدقائك وعائلتك', kind: 'gen', fields: [['who', 'الهدية لمين؟ واهتماماته؟', ''], ['budget', 'الميزانية', '']] },
    { id: 'memory', cat: 'prod', icon: '⬇️', name: 'استيراد ما تعرفه أدوات ذكاء أخرى عنك', kind: 'paste', fields: [['data', 'الصق إجابة الأداة التانية عنك هنا', '']] },
    { id: 'dayplan', cat: 'prod', icon: '🗓️', name: 'بريدك الوارد → خطة يوم كاملة', kind: 'paste', fields: [['data', 'الصق إيميلاتك ومواعيدك هنا', '']] },
    { id: 'overnight', cat: 'prod', icon: '🌙', name: 'مهمة قبل النوم: جاهزة على الفطار', kind: 'queue', fields: [['task', 'المهمة اللي تأجلها دايمًا', '']] },
    { id: 'clone', cat: 'prod', icon: '🔗', name: 'موقع يعجبك؟ نسختك الخاصة منه', kind: 'search', fields: [['url', 'رابط الموقع (https://...)', '']] },
    { id: 'paper', cat: 'prod', icon: '📰', name: 'جريدتك الصباحية في صفحة واحدة', kind: 'gen', fields: [['city', 'مدينتك للطقس', 'القاهرة']] },
    { id: 'voicejudge', cat: 'channel', icon: '🎧', name: 'اسمع عيّنة صوت مصرية واحكم عليها', kind: 'tts', fields: [['line', 'سطر الاختبار (فصحى قصيرة)', 'الولد وقف قدام الباب، وسمع صوت بينادي اسمه من جوه.']] },
    { id: 'engines', cat: 'channel', icon: '🎛️', name: 'توزيع لقطات بطاطس على أرخص محرك', kind: 'gen', fields: [['shots', 'عدد اللقطات ونوعها (حركة/ثابتة)', '']] },
    { id: 'clipcost', cat: 'channel', icon: '🧮', name: 'تكلفة مقطع حركة بالجنيه', kind: 'gen', fields: [['secs', 'مدة المقطع بالثواني', '8'], ['tries', 'محاولات متوقعة', '2']] },
    { id: 'restyle', cat: 'video', icon: '🎨', name: 'استوديو تغيير ستايل الفيديو', kind: 'video', gate: 'الستايلات الحقيقية (VHS/ثلج/احتفالي) بتتنفذ هنا؛ ستايلات الحركة (باليه) حزمة برومبت لمحرك توليد — مش رندر مزيف', fields: [['style', 'الستايل: vhs أو snow أو festive أو ballet', 'vhs']] },
    { id: 'bloopers', cat: 'video', icon: '🤣', name: 'صانع كواليس مضحكة (Bloopers)', kind: 'video', gate: 'مسودة فقط — النشر بقرارك وتقييم أميليا', fields: [['note', 'ملحوظة عن الفيديو (اختياري)', '']] },
    { id: 'homemovie', cat: 'video', icon: '📼', name: 'محول فيديو منزلي تسعيناتي (VHS)', kind: 'video', fields: [['stamp', 'نص ختم التاريخ', '']] },
    { id: 'snowstorm', cat: 'video', icon: '🌨️', name: 'إضافة عاصفة ثلجية للفيديو', kind: 'video', fields: [['density', 'كثافة الثلج 1-10', '6']] }
  ];
  L.ideaById = function (id) { for (var i = 0; i < L.IDEAS.length; i++) if (L.IDEAS[i].id === id) return L.IDEAS[i]; return null; };
  L.searchIdeas = function (q) { var n = normAr(q); if (!n) return L.IDEAS.slice(); return L.IDEAS.filter(function (x) { return normAr(x.name).indexOf(n) >= 0 || normAr(x.cat).indexOf(n) >= 0; }); };

  // ---------- generators (pure logic) ----------
  var CW_BANK = {
    'سينما مصرية': [['فيلم', 'عمل سينمائي'], ['مخرج', 'قائد العمل السينمائي'], ['كاميرا', 'أداة التصوير'], ['مونتاج', 'تجميع اللقطات'], ['سيناريو', 'نص الفيلم'], ['ممثل', 'من يؤدي الدور'], ['شاشة', 'سطح العرض'], ['صوت', 'عنصر سمعي في الفيلم']],
    'بطاطس': [['قصة', 'حكاية قصيرة'], ['رعب', 'نوع يخوف'], ['صوت', 'نورة وعائشة'], ['ترجمة', 'نص محروق على الشاشة'], ['هوك', 'أول ٣ ثوانٍ'], ['مشاهدة', 'رقم يطارده الفريق'], ['قناة', 'بطاطس'], ['مونتاج', 'تجميع المشاهد']],
    'عام': [['شمس', 'نجم النهار'], ['قمر', 'يضيء الليل'], ['بحر', 'ماء واسع'], ['كتاب', 'يُقرأ'], ['قهوة', 'مشروب الصباح'], ['مدرسة', 'مكان التعلم'], ['سفر', 'تنقل بين المدن'], ['صديق', 'رفيق العمر']]
  };
  L.crossword = function (topic, seed) {
    var bank = CW_BANK[topic] || CW_BANK['عام'];
    var words = bank.map(function (w) { return { word: w[0].replace(/\s/g, ''), clue: w[1] }; }).filter(function (w) { return w.word.length >= 3; });
    var size = 12, grid = [], placed = [];
    for (var r = 0; r < size; r++) grid.push(new Array(size).fill(''));
    function canPlace(w, r0, c0, horiz) { for (var i = 0; i < w.length; i++) { var rr = horiz ? r0 : r0 + i, cc = horiz ? c0 + i : c0; if (rr >= size || cc >= size) return false; if (grid[rr][cc] && grid[rr][cc] !== w[i]) return false; } return true; }
    function place(w, r0, c0, horiz) { for (var i = 0; i < w.length; i++) { var rr = horiz ? r0 : r0 + i, cc = horiz ? c0 + i : c0; grid[rr][cc] = w[i]; } }
    var rng = seed || 7; function rnd() { rng = (rng * 1103515245 + 12345) % 2147483648; return rng / 2147483648; }
    words.sort(function (a, b) { return b.word.length - a.word.length; });
    words.forEach(function (w, idx) {
      var done = false;
      for (var t = 0; t < 60 && !done; t++) {
        var horiz = idx === 0 ? true : rnd() > 0.5;
        var r0 = Math.floor(rnd() * (size - 2)), c0 = Math.floor(rnd() * (size - 2));
        if (idx === 0) { r0 = 5; c0 = 2; }
        if (canPlace(w.word, r0, c0, horiz)) { place(w.word, r0, c0, horiz); placed.push({ word: w.word, clue: w.clue, row: r0, col: c0, horiz: horiz }); done = true; }
      }
    });
    return { size: size, grid: grid, placed: placed, topic: topic || 'عام' };
  };
  L.crosswordText = function (cw) {
    var out = ['🧩 كلمات متقاطعة اليوم — ' + cw.topic + ' (' + todayStr() + ')', ''];
    cw.grid.forEach(function (row) { out.push(row.map(function (c) { return c ? '⬜' : '⬛'; }).join('')); });
    out.push('', 'التلميحات:');
    cw.placed.forEach(function (p, i) { out.push((i + 1) + '. (' + (p.horiz ? 'أفقي' : 'رأسي') + ' — صف ' + (p.row + 1) + '، عمود ' + (p.col + 1) + ') ' + p.clue + ' (' + p.word.length + ' حروف)'); });
    out.push('', 'الحلول: ' + cw.placed.map(function (p) { return p.word; }).join('، '));
    return out.join('\n');
  };

  var QUIZ = [
    { q: 'يومك المثالي يبدأ بإيه؟', opts: [['قهوة وتخطيط هادي', 'مخطط'], ['موسيقى وحركة', 'طاقة'], ['رسالة من صاحبك', 'اجتماعي'], ['شغل على مشروعك', 'صانع']] },
    { q: 'لو عندك ساعة فاضية فجأة؟', opts: [['أتعلم حاجة جديدة', 'صانع'], ['أكلم حد بحبه', 'اجتماعي'], ['أرتب وأخطط لبكرة', 'مخطط'], ['ألعب أو أتحرك', 'طاقة']] },
    { q: 'أصحابك بيوصفوك بإيه؟', opts: [['المنظم', 'مخطط'], ['المبدع', 'صانع'], ['اللي بيجمع الناس', 'اجتماعي'], ['المغامر', 'طاقة']] },
    { q: 'تختار مشروعك الجاي على أساس؟', opts: [['العائد والخطة', 'مخطط'], ['الشغف والفكرة', 'صانع'], ['الناس اللي هتشتغل معاهم', 'اجتماعي'], ['الإثارة والتجربة', 'طاقة']] }
  ];
  var QUIZ_RES = { 'مخطط': '🧭 المخطط الهادي — قوتك في الترتيب والرؤية البعيدة. خطوتك النهاردة: اكتب أهم ٣ حاجات وابدأ بأصعبهم.', 'صانع': '🛠️ الصانع — بتبني بيدك وبتتعلم بالتجربة. خطوتك النهاردة: نسخة صغيرة شغالة من فكرتك قبل ما تكبرها.', 'اجتماعي': '🤝 الجامع — طاقتك في الناس والعلاقات. خطوتك النهاردة: رسالة واحدة لحد ممكن يفتح لك باب.', 'طاقة': '⚡ المحرك — حماسك بيحرك اللي حواليك. خطوتك النهاردة: حوّل طاقتك لمهمة واحدة منجزة قبل الضهر.' };
  L.quizToday = function (daySeed) { var d = daySeed == null ? Math.floor(Date.now() / 86400000) : daySeed; return [QUIZ[d % QUIZ.length], QUIZ[(d + 1) % QUIZ.length]]; };
  L.quizResult = function (picks) { var c = {}; (picks || []).forEach(function (p) { c[p] = (c[p] || 0) + 1; }); var best = null, bn = -1; Object.keys(c).forEach(function (k) { if (c[k] > bn) { bn = c[k]; best = k; } }); return best ? QUIZ_RES[best] : 'جاوب السؤالين الأول'; };

  L.savingsPlan = function (goal, months, spent) {
    var g = num(goal), m = num(months), s = num(spent);
    if (!g || !m || m <= 0) return { ok: false, text: 'اكتب الهدف وعدد الشهور بأرقام صحيحة' };
    var perMonth = g / m, perWeek = perMonth / 4.33;
    var lines = ['🎯 هدفك: ' + g.toLocaleString('ar-EG') + ' جنيه في ' + m + ' شهر', '• محتاج تدخر: ' + Math.round(perMonth).toLocaleString('ar-EG') + ' جنيه/شهر (≈ ' + Math.round(perWeek).toLocaleString('ar-EG') + '/أسبوع)'];
    if (s != null) { lines.push('• مصروفك الشهر ده: ' + s.toLocaleString('ar-EG') + ' جنيه'); lines.push(s > perMonth ? '⚠️ بره المسار: مصروفك عدّى حصة الادخار الشهرية — قلّل ' + Math.round(s - perMonth).toLocaleString('ar-EG') + ' جنيه أو مدّ المدة شهر' : '✅ على المسار لحد دلوقتي'); }
    lines.push('تنبيه الخروج عن المسار بيظهر هنا كل ما تحدّث مصروفك، وبيتلخص في تقريرك اليومي.');
    return { ok: true, perMonth: Math.round(perMonth), text: lines.join('\n') };
  };

  L.clipCost = function (secs, tries) {
    var s = num(secs) || 8, t = Math.max(1, num(tries) || 1);
    var clips = Math.ceil(s / 8);
    var flowCr = clips * 10 * t;
    var lines = ['🧮 تكلفة مقطع حركة ' + s + ' ثوانٍ × ' + t + ' محاولة:', '• Google Flow (Veo 3.1 Lite): ' + clips + ' كليب × ١٠ كريديت × ' + t + ' = ' + flowCr + ' كريديت (المجاني اليومي ٥٠ — يعني ' + (flowCr <= 50 ? 'يكفي يوم واحد' : Math.ceil(flowCr / 50) + ' أيام مجانية') + ')',
      '• Kimitly (بالجنيه): الأسعار بتتغير — اسأل زيكو يبحث السعر الحي قبل أي دفع، والدفع قرارك',
      '• Dahab / Google AI Plus: اشتراكات شهرية — تصلح لو حجمك الشهري كبير، قارن قبل الاشتراك',
      '• البديل المجاني دايمًا: صور ثابتة + حركة كاميرا (Ken Burns) عند زيكو بصفر كريديت'];
    return { ok: true, flowCredits: flowCr, text: lines.join('\n') };
  };

  L.engineRouting = function (shotsText) {
    var t = String(shotsText || ''); var n = num(t) || 5;
    var motion = /حركة|motion/i.test(t) ? n : Math.ceil(n / 2);
    var stills = Math.max(0, n - motion);
    var lines = ['🎛️ توزيع ' + n + ' لقطة على أرخص محرك مجاني:', '• لقطات حركة (' + motion + '): Flow Veo Lite — ' + (motion * 10) + ' كريديت (تحقق من الرصيد قبل السحب، ووقف عند أي سحب مختلف)',
      '• لقطات ثابتة (' + stills + '): صور Flow بصفر كريديت + حركة كاميرا عند التجميع',
      '• بديل عند نفاد Flow: Agnes (انتبه: الرفض بيسحب كريديت) أو Colab Wan عند تجدد الحصة',
      '• الصوت: نورة للطويل وعائشة للقصير على Groq — صفر كريديت فيديو'];
    return { ok: true, text: lines.join('\n') };
  };

  L.triageMail = function (text) {
    var parts = String(text || '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!parts.length) return { ok: false, text: 'الصق إيميلاتك الأول (كل إيميل في فقرة لوحده)' };
    var urgent = [], action = [], info = [], noise = [];
    parts.forEach(function (p) {
      var n = normAr(p);
      if (/عاجل|urgent|تاكيد|confirm|موعد|deadline|فاتوره|invoice|دفع|payment|رمز|code/.test(n)) urgent.push(p);
      else if (/رد|reply|اجتماع|meeting|طلب|request|موافق|approve|توقيع|sign/.test(n)) action.push(p);
      else if (/عرض|خصم|discount|newsletter|نشرة|اعلان|sale/.test(n)) noise.push(p);
      else info.push(p);
    });
    function sec(title, arr) { return arr.length ? '\n' + title + ' (' + arr.length + '):\n' + arr.map(function (x) { return '• ' + x.slice(0, 120).replace(/\n/g, ' '); }).join('\n') : ''; }
    return { ok: true, counts: { urgent: urgent.length, action: action.length, info: info.length, noise: noise.length }, text: '📥 فرز بريدك (' + parts.length + ' رسالة):' + sec('🔴 عاجل/يحتاج قرارك', urgent) + sec('🟡 يحتاج رد', action) + sec('🔵 للعلم', info) + sec('⚪ ضوضاء (نشرة/عروض — كتم مقترح)', noise) + '\n\nزيكو ما بيحذفش ولا يرد من نفسه — الفرز ده مسودة لقرارك.' };
  };

  L.findSubs = function (text) {
    var lines2 = String(text || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var hits = [];
    var known = ['netflix', 'spotify', 'youtube premium', 'icloud', 'google one', 'amazon', 'prime', 'shahid', 'osn', 'disney', 'hbo', 'canva', 'adobe', 'microsoft', 'office', 'chatgpt', 'اشتراك', 'subscription', 'تجديد', 'renewal'];
    lines2.forEach(function (ln) { var n = normAr(ln); for (var i = 0; i < known.length; i++) { if (n.indexOf(normAr(known[i])) >= 0) { hits.push(ln.slice(0, 140)); break; } } });
    if (!hits.length) return { ok: false, text: 'ما لقيتش اشتراكات معروفة في النص — جرّب كشف حساب بنكي أو إيميلات «تم التجديد»' };
    return { ok: true, hits: hits, text: '✂️ اشتراكات محتملة (' + hits.length + '):\n' + hits.map(function (h) { return '• ' + h; }).join('\n') + '\n\nلكل اشتراك: زيكو يجهّز خطوات الإلغاء، والإلغاء الفعلي بتأكيدك واحد واحد.' };
  };

  L.dayPlan = function (text) {
    var tr = L.triageMail(text); if (!tr.ok) return tr;
    var times = String(text).match(/\b([01]?\d|2[0-3])[:.][0-5]\d\b/g) || [];
    return { ok: true, text: '🗓️ خطة يومك — ' + todayStr() + '\n' + (times.length ? 'مواعيد مذكورة: ' + times.join('، ') + '\n' : '') + tr.text + '\n\nترتيب مقترح: العاجل الأول، بعدين الردود، وسيب الضوضاء لآخر اليوم.' };
  };

  L.igSummary = function (text) {
    var t = String(text || ''); if (t.trim().length < 40) return { ok: false, text: 'الصق كابشنات ومنشورات أكتر (٤٠ حرف على الأقل) — زيكو ما بيقراش حسابك من غير بياناتك' };
    var words = t.split(/\s+/).filter(Boolean);
    var tags = (t.match(/#[^\s#]+/g) || []);
    var freq = {}; tags.forEach(function (x) { freq[x] = (freq[x] || 0) + 1; });
    var top = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 5);
    return { ok: true, text: '📔 ملخص سنتك من بياناتك (' + words.length + ' كلمة):\n• أكتر هاشتاجاتك: ' + (top.join('، ') || 'مفيش هاشتاجات في النص') + '\n• أول سطر كتبته: «' + t.trim().slice(0, 90) + '…»\n• آخر سطر: «…' + t.trim().slice(-90) + '»\n\nدي بداية من النص الملصوق — للملخص الكامل بالصور واللحظات، ارفع لقطات أو صدّر بياناتك من إنستجرام والصقها هنا.' };
  };

  L.memoryImport = function (text) {
    var lines2 = String(text || '').split('\n').map(function (x) { return x.replace(/^[-•*\d.)\s]+/, '').trim(); }).filter(function (x) { return x.length > 8; });
    if (!lines2.length) return { ok: false, text: 'الصق إجابة الأداة التانية الأول' };
    return { ok: true, facts: lines2.slice(0, 30), text: '⬇️ حقائق مقترحة للحفظ (' + Math.min(30, lines2.length) + '):\n' + lines2.slice(0, 30).map(function (x, i) { return (i + 1) + '. ' + x.slice(0, 140); }).join('\n') + '\n\nراجعها: اللي مش صح شيله قبل الحفظ — زيكو بيحفظ اللي تختاره بس.' };
  };

  L.styleGuide = function (likes) {
    var t = String(likes || ''); if (!t.trim()) return { ok: false, text: 'قولّي بتحب تلبس وتشتري إيه وألوانك المفضلة' };
    return { ok: true, text: '👕 ملف تسوقك:\n• ذوقك: ' + t.slice(0, 200) + '\n• قاعدة الشراء: قطعة واحدة ممتازة أرخص على المدى الطويل من ٣ متوسطين\n• قبل أي شراء: قارن ٣ بائعين، واقرأ تقييمات اللي اشتروا فعلًا (قدرة «أفضل منتج»)\n• الإطلالة: لون أساسي واحد + لون مكمل + قطعة مميزة واحدة بس' };
  };

  L.giftIdeas = function (who, budget) {
    var w = String(who || ''); if (!w.trim()) return { ok: false, text: 'الهدية لمين واهتماماته إيه؟' };
    var b = num(budget);
    return { ok: true, text: '🎁 أفكار هدايا لـ' + w.slice(0, 80) + (b ? ' (ميزانية ' + b.toLocaleString('ar-EG') + ' جنيه)' : '') + ':\n• هدية تجربة: تذكرة/دعوة/نشاط بيحبه — بتفضل في الذاكرة أطول من أي غرض\n• هدية عملية: حاجة بيستخدمها كل يوم بنسخة أجود\n• هدية شخصية: صورة/رسالة/حاجة من صنعك — أرخص وأغلى في المعنى\n\nاختار اتجاه وزيكو يبحث أسعار وروابط شراء حقيقية (الشراء بكلمتك).' };
  };

  L.newspaper = function (parts) {
    parts = parts || {};
    return '📰 جريدة زيكو الصباحية — ' + todayStr() + '\n' + '─'.repeat(28) + '\n🌤️ الطقس: ' + (parts.weather || 'اضغط «حدّث» لجلب طقس مدينتك') + '\n🗓️ مهامك: ' + (parts.tasks || 'مفيش مهام مسجلة — ضيفها من لوحة المهام') + '\n🎬 بطاطس: ' + (parts.channel || 'أرقام القناة بتتحدث في تقرير ١٩:٠٠') + '\n⏳ قرارات مستنية كلمتك: ' + (parts.decisions || 'راجع لوحة المعلومات') + '\n💡 فكرة اليوم: ' + (parts.idea || 'جرّب قدرة جديدة من لوحة الأفكار');
  };

  L.podcastScript = function (topic, script) {
    var s = String(script || '').trim();
    if (s) return { ok: true, lines: s.split('\n').map(function (x) { return x.trim(); }).filter(Boolean), draft: false };
    var t = String(topic || '').trim(); if (!t) return { ok: false, text: 'اكتب موضوع الحلقة أو الصق نصها' };
    return { ok: true, draft: true, lines: ['أهلًا بيكم في حلقة جديدة عن ' + t + '.', 'النهاردة هنفهم الموضوع من الصفر، وبأمثلة من حياتنا اليومية.', 'أهم نقطة لازم تفتكرها: ابدأ صغير، وكرر، وعدّل على حسب النتيجة.', 'وفي آخر الحلقة، سؤال ليك: إيه أول خطوة هتعملها النهاردة؟', 'شكرًا لسماعكم، ونتقابل في الحلقة الجاية.'] };
  };

  L.gameHtml = function (type, imgData) {
    var t = type === 'runner' ? 'runner' : 'mole';
    var img = imgData || '';
    var body = t === 'mole'
      ? '<div id="g" style="display:grid;grid-template-columns:repeat(3,90px);gap:10px;justify-content:center"></div><p>النقاط: <b id="s">0</b> — الوقت: <b id="tm">30</b></p><script>var s=0,tm=30,g=document.getElementById("g");for(var i=0;i<9;i++){var d=document.createElement("div");d.style.cssText="width:90px;height:90px;background:#2a3352;border-radius:14px;display:flex;align-items:center;justify-content:center;cursor:pointer";d.onclick=function(){if(this.dataset.on){s++;document.getElementById("s").textContent=s;this.dataset.on="";this.innerHTML=""}};g.appendChild(d)}function pop(){var c=g.children[Math.floor(Math.random()*9)];c.dataset.on="1";c.innerHTML=' + (img ? '"<img src=\\"' + 'IMG' + '\\" style=\\"width:70px;height:70px;border-radius:50%;object-fit:cover\\">"' : '"😀"') + ';setTimeout(function(){c.dataset.on="";c.innerHTML=""},700)}var iv=setInterval(pop,800);var tv=setInterval(function(){tm--;document.getElementById("tm").textContent=tm;if(tm<=0){clearInterval(iv);clearInterval(tv);alert("خلصت! نقاطك: "+s)}},1000);<\/script>'
      : '<canvas id="c" width="360" height="200" style="background:#10101f;border-radius:14px"></canvas><p>اضغط أو المس للقفز — النقاط: <b id="s">0</b></p><script>var c=document.getElementById("c"),x=c.getContext("2d"),y=150,vy=0,s=0,obs=[],im=new Image();im.src=' + JSON.stringify(img) + ';function j(){if(y>=150)vy=-11}c.onclick=j;document.onkeydown=function(e){if(e.code==="Space")j()};setInterval(function(){vy+=0.7;y+=vy;if(y>150){y=150;vy=0}if(Math.random()<0.02)obs.push(360);obs=obs.map(function(o){return o-4}).filter(function(o){return o>-20});s++;document.getElementById("s").textContent=Math.floor(s/10);x.clearRect(0,0,360,200);x.fillStyle="#2a3352";x.fillRect(0,180,360,4);if(im.src&&im.complete)x.drawImage(im,40,y-40,40,40);else{x.fillStyle="#ffd23f";x.fillRect(40,y-40,40,40)}x.fillStyle="#ff5c7a";obs.forEach(function(o){x.fillRect(o,160,16,20);if(o<80&&o>40&&y>130){alert("خبطت! نقاطك: "+Math.floor(s/10));obs=[];s=0}})},30);<\/script>';
    if (img && t === 'mole') body = body.replace('IMG', img);
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>لعبة زيكو</title></head><body style="font-family:sans-serif;background:#0b0b18;color:#fff;text-align:center;padding:20px"><h2>🎮 لعبتك من زيكو</h2>' + body + '</body></html>';
  };

  L.negotiateScript = function (isp, area) {
    return '📞 نص التفاوض مع ' + (isp || 'شركة الإنترنت') + ':\n«أنا عميل من فترة، وفاتورتي بقت أعلى من عروض المنافسين في ' + (area || 'منطقتي') + '. عايز أكمل معاكم بس محتاج عرض احتفاظ: نفس السرعة بسعر أقل أو سرعة أعلى بنفس السعر. إيه أفضل عرض تقدروا تقدموه قبل ما أحوّل؟»\n\nلو الرد ضعيف: اطلب قسم الاحتفاظ بالعملاء (Retention)، وسجّل اسم الموظف ورقم الطلب. أي تغيير خطة بتأكيدك أنت.';
  };
  L.claimDraft = function (what) {
    return '⚖️ مسودة مطالبة — ' + (what || 'التسوية') + ':\nالاسم: [اسمك الكامل]\nالمنتج/الخدمة: ' + (what || '[ ]') + '\nتاريخ الشراء: [ ] — إثبات الشراء: [فاتورة/إيميل تأكيد]\nأطلب التعويض المستحق ضمن التسوية المعلنة، وأرفق إثبات الشراء.\n\nراجع البيانات وابعته بنفسك من قناة التسوية الرسمية — زيكو ما بيبعتش مطالبات باسمك.';
  };
  L.priceClaim = function (item, paid, nowPrice) {
    return '🏷️ مطالبة فرق سعر:\nاشتريت «' + (item || '') + '» بـ' + (paid || '') + '، والسعر الحالي ' + (nowPrice || '[من نتيجة البحث]') + '.\nأطلب استرداد الفرق أو رصيد متجر حسب سياسة الاسترجاع السعري عندكم، ومرفق إثبات الشراء.\n\nابعتها بنفسك للمتجر — زيكو جهّز النص بس.';
  };
  L.marketMsg = function (want, budget) {
    return '🏪 رسالة تفاوض جاهزة:\n«مساء الخير، مهتم بـ' + (want || 'المنتج') + '. حالته إيه بالظبط وفيه أي عيوب؟ آخر سعر ممكن توصله ' + (budget ? 'في حدود ' + budget : '') + '؟ لو مناسب نتفق على مكان استلام آمن.»\n\nما تدفعش مقدمًا لأي حد، وقابل في مكان عام — أي التزام بعد تأكيدك.';
  };
  L.roomBrief = function (style) {
    return '🛋️ موجز إعادة تصميم الغرفة (' + (style || 'مودرن') + '):\n• نقطة التركيز: رتّب أكبر قطعة أثاث على أطول حائط وسيب مسار حركة ٩٠ سم على الأقل\n• الإضاءة: ٣ طبقات (سقف + جانبية دافية + لمسة موجهة)\n• الألوان: أساسي هادي + مكمل واحد + لمسة جريئة صغيرة\n• التخزين: استغل الارتفاع بدل الأرضية\n\nارفع صورة الغرفة وزيكو يولّد تصور بصري بالستايل ده (نتيجة تقريبية للتصور، مش مخطط تنفيذي).';
  };
  L.TOUR = [
    ['أهلًا بيك في زيكو 👋', 'أنا وكيلك التنفيذي: بديك أمر قصير وأنا أحوّله لخطة وأنفّذ الآمن وأرجعلك بتقرير.'],
    ['💡 لوحة الأفكار', '٤٠ قدرة جاهزة: سفر، فلوس، تسوق، بودكاست، ألعاب، جريدة صباحية، وستايلات فيديو — كل واحدة بضغطة.'],
    ['🧭 وكيلك التنفيذي', 'منصات الشغل الحر: دراسة، تسجيل، بروفايل، عروض — والوقفات الصلبة (فلوس/هوية/اختبارات) بتقف عندك.'],
    ['🎬 أدوات الإنتاج', 'صوت نورة وعائشة، ترجمة محروقة، استوديو فيديو، وأدوات GitHub الـ١٧.'],
    ['قاعدة الصدق', '«تم» عندي معناها شفت الدليل. لو مش متأكد هقولك «مش متأكد» بدل ما أخمّن.']
  ];

  // ---------- video restyle logic (pure parts) ----------
  L.STYLES = {
    vhs: { name: '📼 VHS تسعيناتي', real: true, desc: 'ختم تاريخ بعدّاد ثوانٍ + حبيبات + ألوان باهتة + خطوط مسح' },
    snow: { name: '🌨️ عاصفة ثلجية', real: true, desc: 'ثلج متساقط بيزيد تدريجيًا فوق الفيديو' },
    festive: { name: '🎄 احتفالي', real: true, desc: 'درجة لون دافية احتفالية + ثلج خفيف + إطار ذهبي' },
    ballet: { name: '🩰 باليه احتفالي', real: false, desc: 'ستايل حركة — يحتاج محرك توليد فيديو: حزمة برومبت جاهزة، مش رندر هنا' }
  };
  L.stylePromptPack = function (style) {
    var packs = {
      ballet: 'برومبت لمحرك توليد فيديو (Flow/Kling — الصرف بكلمة تيفا):\n"Transform the subject\'s movement into graceful holiday ballet choreography, same person, same outfit colors, festive stage lighting, gentle snowfall, keep original audio and dialogue unchanged, 9:16 vertical, photorealistic, smooth slow-motion turns"\nسلبيات: no face change, no extra people, no text, no watermark.\nخطوات: ارفع الفيديو كمرجع حركة، ولّد ٨ ثوانٍ أولًا للقياس، وقارن الصوت الأصلي قبل الاعتماد.',
      vhs: 'ستايل VHS بيتنفذ هنا مباشرة — اختر «نفّذ» تحت.',
      snow: 'الثلج بيتنفذ هنا مباشرة — اختر «نفّذ» تحت.',
      festive: 'الاحتفالي بيتنفذ هنا مباشرة — اختر «نفّذ» تحت.'
    };
    return packs[style] || packs.vhs;
  };
  // silence/pause detection over RMS samples (pure; UI feeds real samples from WebAudio)
  L.findPauses = function (samples, opts) {
    opts = opts || {}; var thr = opts.threshold || 0.02, minDur = opts.minDur || 0.6, step = opts.step || 0.1;
    var out = [], start = -1;
    for (var i = 0; i < samples.length; i++) {
      var quiet = samples[i] < thr;
      if (quiet && start < 0) start = i;
      if ((!quiet || i === samples.length - 1) && start >= 0) {
        var end = quiet && i === samples.length - 1 ? i + 1 : i;
        var dur = (end - start) * step;
        if (dur >= minDur) out.push({ from: r1(start * step), to: r1(end * step), dur: r1(dur) });
        start = -1;
      }
    }
    return out;
  };
  L.BLOOPER_CAPTIONS = ['😅 استنى… نعيد؟', '🤣 لحظة صمت محرجة', '😂 إيه اللي حصل؟', '🎬 كت! من تاني', '🙈 أووبس'];
  L.blooperPlan = function (pauses) {
    if (!pauses || !pauses.length) return { ok: false, text: 'ما لقيتش وقفات صمت واضحة في الصوت — جرّب فيديو فيه كلام ووقفات، أو قص يدوي من محرر الفيديو' };
    var segs = pauses.slice(0, 8).map(function (p, i) { return { from: Math.max(0, p.from - 1.2), to: p.to + 0.8, caption: L.BLOOPER_CAPTIONS[i % L.BLOOPER_CAPTIONS.length] }; });
    return { ok: true, segments: segs, text: '🤣 خطة الكواليس: ' + segs.length + ' لحظة (وقفة صمت + سياق قبلها وبعدها):\n' + segs.map(function (s, i) { return (i + 1) + '. ' + s.from + '–' + s.to + 'ث — ' + s.caption; }).join('\n') + '\n\nدي مسودة كواليس — النشر بقرارك وتقييم أميليا.' };
  };
  L.snowPlan = function (density, duration) {
    var d = Math.max(1, Math.min(10, num(density) || 6));
    return { flakes: d * 18, ramp: 'الكثافة بتزيد تدريجيًا أول ' + Math.min(5, Math.round((duration || 10) / 3)) + ' ثوانٍ لحد ما توصل ' + d + '/10' };
  };
  L.vhsStamp = function (base, t) {
    var d = base ? new Date(base) : new Date();
    var s = new Date(d.getTime() + (t || 0) * 1000);
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return 'PM ' + p2(s.getHours() % 12 || 12) + ':' + p2(s.getMinutes()) + ':' + p2(s.getSeconds()) + '  ' + p2(s.getMonth() + 1) + '/' + p2(s.getDate()) + '/' + s.getFullYear();
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; }
  if (typeof document === 'undefined') return;

  // ---------- UI ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  function copyText(t, btn) {
    try {
      var done = function () { if (btn) { var o = btn.textContent; btn.textContent = 'اتنسخ ✓'; setTimeout(function () { btn.textContent = o; }, 1200); } };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done).catch(function () {}); return; }
      var ta = el('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta); done();
    } catch (e) {}
  }
  function chatSay(text) { try { if (typeof window.addMsg === 'function') { window.addMsg(text, 'bot'); return; } } catch (e) {} }
  function prefillComposer(text) { var inp = document.getElementById('input'); if (inp) { inp.value = text; inp.focus(); inp.dispatchEvent(new Event('input', { bubbles: true })); } }
  function store(k, v) { try { localStorage.setItem('zx72_' + k, JSON.stringify(v)); } catch (e) {} }
  function load(k, d) { try { var v = localStorage.getItem('zx72_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function download(name, blob) { var a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

  function apiSearch(body) {
    return fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'رد غير مقروء' }; }); })
      .catch(function (e) { return { ok: false, error: 'شبكة: ' + (e && e.message || e) }; });
  }
  function webSearch(q) { return apiSearch({ q: q }); }
  function saveJson(name, obj) { return apiSearch({ action: 'save_json', name: name, data: obj }).catch(function () { return null; }); }
  function resultsHtml(res) {
    if (!res || !res.ok || !res.results || !res.results.length) return '<div>مش متأكد — البحث ما رجعش نتائج (' + esc((res && res.error) || 'لا نتائج') + '). جرّب صياغة تانية.</div>';
    return res.results.slice(0, 6).map(function (r) {
      return '<div style="border:1px solid var(--line,#2a3352);border-radius:10px;padding:8px;margin:6px 0"><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.title || r.url) + '</a><div style="font-size:12.5px;opacity:.85">' + esc((r.snippet || '').slice(0, 220)) + '</div><div style="font-size:11px;opacity:.6">' + esc(r.domain || r.source || '') + '</div></div>';
    }).join('');
  }
  function ttsLine(text, voice) {
    return fetch('/api/transcribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok(), action: 'tts', text: text, voice: voice }) })
      .then(function (r) { return r.json().catch(function () { return null; }); }).catch(function () { return null; });
  }
  function b64ToBuf(b64) { var bin = atob(b64), buf = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); return buf.buffer; }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta72panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row');
  var h = el('h3', null, '💡 أفكار — ٤٠ قدرة بضغطة واحدة'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);
  function openPanel(id) { render(id); wrap.style.display = 'flex'; }
  function closePanel() { wrap.style.display = 'none'; }

  var activeCat = 'all', query = '';
  function render(openId) {
    body.textContent = '';
    var intro = el('div', null, 'كل قدرة هنا مربوطة بتدفق شغال: بحث حي بروابط، مولدات، صوت نورة وعائشة، ومعالجة فيديو. الحجز والدفع والإلغاء والتقديم يقفوا عند كلمتك، و«تم» بدليل أو «مش متأكد».');
    intro.style.cssText = 'font-size:13px;line-height:1.7;margin-bottom:8px'; body.appendChild(intro);
    var search = el('input', 'ta22btn'); search.placeholder = 'دوّر على قدرة…'; search.value = query; search.style.cssText = 'width:100%;margin-bottom:8px;text-align:right';
    search.oninput = function () { query = search.value; renderList(); };
    body.appendChild(search);
    var chips = el('div'); chips.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px';
    [{ id: 'all', name: 'الكل (40)' }].concat(L.CATS).forEach(function (c) {
      var b = el('button', 'ta22btn' + (activeCat === c.id ? ' primary' : ''), c.name);
      b.onclick = function () { activeCat = c.id; render(openId); };
      chips.appendChild(b);
    });
    body.appendChild(chips);
    var list = el('div'); list.id = 'ta72list'; body.appendChild(list);
    function renderList() {
      list.textContent = '';
      var ideas = L.searchIdeas(query).filter(function (i) { return activeCat === 'all' || i.cat === activeCat; });
      if (!ideas.length) { list.appendChild(el('div', null, 'مفيش قدرة بالاسم ده — جرّب كلمة تانية')); return; }
      ideas.forEach(function (idea) { list.appendChild(ideaCard(idea, openId === idea.id)); });
    }
    renderList();
    if (openId) { var t = document.getElementById('ta72card-' + openId); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); }
  }

  function ideaCard(idea, expanded) {
    var c = el('div'); c.id = 'ta72card-' + idea.id;
    c.style.cssText = 'border:1px solid var(--line,#2a3352);border-radius:12px;padding:10px;margin:6px 0';
    var title = el('div'); title.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;cursor:pointer';
    title.appendChild(el('strong', null, idea.icon + ' ' + idea.name));
    var tog = el('button', 'ta22btn', expanded ? 'اقفل' : 'افتح'); tog.style.marginInlineStart = 'auto';
    title.appendChild(tog); c.appendChild(title);
    if (idea.gate) { var g = el('div', null, '⛔ ' + idea.gate); g.style.cssText = 'font-size:12px;color:#ffb020;margin-top:4px'; c.appendChild(g); }
    var flow = el('div'); flow.style.display = expanded ? 'block' : 'none'; c.appendChild(flow);
    tog.onclick = function () { var open = flow.style.display !== 'none'; flow.style.display = open ? 'none' : 'block'; tog.textContent = open ? 'افتح' : 'اقفل'; if (!open && !flow.dataset.built) { buildFlow(idea, flow); flow.dataset.built = '1'; } };
    if (expanded) { buildFlow(idea, flow); flow.dataset.built = '1'; }
    return c;
  }

  function buildFlow(idea, flow) {
    var vals = {};
    (idea.fields || []).forEach(function (fd) {
      var lab = el('label', null, fd[1]); lab.style.cssText = 'display:block;font-size:12.5px;margin-top:8px';
      var inp = fd[1].length > 40 || /الصق|نص|بيانات|إيميلات/.test(fd[1]) ? el('textarea', 'ta22btn') : el('input', 'ta22btn');
      inp.style.cssText = 'width:100%;text-align:right;margin-top:4px'; inp.value = fd[2] || ''; inp.rows = 4;
      inp.oninput = function () { vals[fd[0]] = inp.value; }; vals[fd[0]] = inp.value;
      flow.appendChild(lab); flow.appendChild(inp);
    });
    var out = el('div'); out.style.cssText = 'white-space:pre-wrap;font-size:13px;line-height:1.7;margin-top:10px';
    var btnRow = el('div'); btnRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px';
    var run = el('button', 'ta22btn primary', '▶ نفّذ');
    var cp = el('button', 'ta22btn', 'نسخ النتيجة'); cp.onclick = function () { copyText(out.textContent || '', cp); };
    var snd = el('button', 'ta22btn', 'ابعت في الشات'); snd.onclick = function () { if (out.textContent) { chatSay(out.textContent); closePanel(); } };
    btnRow.appendChild(run); btnRow.appendChild(cp); btnRow.appendChild(snd);
    flow.appendChild(btnRow); flow.appendChild(out);
    run.onclick = function () { runFlow(idea, vals, out, run); };
    if (idea.kind === 'video') buildVideoFlow(idea, vals, out, run, flow);
    if (idea.kind === 'photo' || idea.id === 'game') buildPhotoFlow(idea, vals, out, flow);
    if (idea.id === 'quiz') buildQuizFlow(out, flow);
    if (idea.id === 'dash') buildDashFlow(out, flow);
    if (idea.id === 'tour') buildTourFlow(out, flow);
  }

  function busy(run, on) { if (run) { run.disabled = on; run.textContent = on ? '⏳ شغال…' : '▶ نفّذ'; } }

  function runFlow(idea, f, out, run) {
    busy(run, true);
    var done = function (html, isHtml) { if (isHtml) out.innerHTML = html; else out.textContent = html; busy(run, false); };
    try {
      if (idea.kind === 'search' || idea.kind === 'track') {
        var qs = idea.q ? idea.q(f) : [];
        if (idea.id === 'clone') {
          var url = String(f.url || '').trim();
          if (!/^https:\/\//i.test(url)) { done('حط رابط https صحيح للموقع اللي يعجبك'); return; }
          apiSearch({ action: 'fetch_url', url: url }).then(function (res) {
            var txt = res && res.ok ? ('🔗 درست الموقع: ' + (res.title || url) + '\n• كلمات: ' + (res.words || '؟') + ' — قراءة ≈ ' + (res.readingMinutes || '؟') + ' دقيقة\n• ملخص: ' + ((res.summary || res.excerpt || '').slice(0, 400)) + '\n\nخطوة البناء: زيكو يبني نسختك الخاصة (مش نسخ حرفي لمحتوى غيرك) من استوديو البرمجة — اضغط «ابنِ نسختي» تحت.') : 'مش متأكد — ما قدرتش أقرأ الموقع (' + ((res && res.error) || 'خطأ') + ')';
            done(txt);
            if (res && res.ok) { var bb = el('button', 'ta22btn primary', 'ابنِ نسختي في الشات'); bb.onclick = function () { prefillComposer('ابنِ لي موقعًا مستوحى من ' + url + ' بتصميم خاص بي، صفحة واحدة عربية RTL'); closePanel(); }; out.appendChild(bb); }
          });
          return;
        }
        if (idea.id === 'savings') { var sp = L.savingsPlan(f.goal, f.months, f.spend); if (sp.ok) store('savings', { goal: f.goal, months: f.months, spend: f.spend, at: Date.now() }); done(sp.text); return; }
        out.innerHTML = '⏳ ببحث…';
        Promise.all(qs.map(webSearch)).then(function (all) {
          var html = qs.map(function (q, i) { return '<h4>🔎 ' + esc(q) + '</h4>' + resultsHtml(all[i]); }).join('');
          if (idea.id === 'internet') html += '<div style="white-space:pre-wrap;margin-top:8px">' + esc(L.negotiateScript(f.isp, f.area)) + '</div>';
          if (idea.id === 'settlements') html += '<div style="white-space:pre-wrap;margin-top:8px">' + esc(L.claimDraft(f.what)) + '</div>';
          if (idea.id === 'market') html += '<div style="white-space:pre-wrap;margin-top:8px">' + esc(L.marketMsg(f.want, f.budget)) + '</div>';
          if (idea.id === 'pricedrop') { html += '<div style="white-space:pre-wrap;margin-top:8px">' + esc(L.priceClaim(f.item, f.paid, '')) + '</div>'; var log = load('pricedrop', []); log.push({ item: f.item, paid: f.paid, at: Date.now() }); store('pricedrop', log); }
          if (idea.id === 'flight') { var fl = load('flights', []); fl.push({ code: f.code, date: f.date, at: Date.now() }); store('flights', fl); html += '<div style="margin-top:8px">✈️ اتسجلت الرحلة للمتابعة — حالتها بتظهر في تقريرك اليومي، والتأكيد النهائي من شركة الطيران.</div>'; }
          done(html, true);
        });
        return;
      }
      if (idea.kind === 'paste') {
        if (idea.id === 'triage') { done(L.triageMail(f.mail).text); return; }
        if (idea.id === 'dayplan') { done(L.dayPlan(f.data).text); return; }
        if (idea.id === 'subs') { done(L.findSubs(f.data).text); return; }
        if (idea.id === 'igyear') { done(L.igSummary(f.data).text); return; }
        if (idea.id === 'memory') {
          var mi = L.memoryImport(f.data); done(mi.text);
          if (mi.ok) { var sv = el('button', 'ta22btn primary', 'احفظ الحقائق دي'); sv.onclick = function () { store('memory_facts', mi.facts); saveJson('zx72_memory_facts.json', mi.facts); sv.textContent = 'اتحفظت ✓'; }; out.appendChild(sv); }
          return;
        }
      }
      if (idea.kind === 'queue') {
        var t = String(f.task || '').trim(); if (!t) { done('اكتب المهمة الأول'); return; }
        var q = load('overnight', []); q.push({ task: t, at: Date.now(), status: 'queued' }); store('overnight', q);
        saveJson('zx72_overnight.json', q);
        done('🌙 اتسجلت مهمتك لليلة: «' + t + '»\nهتتنفذ في دورة الليل ونتيجتها تظهر في تقرير الصباح ولوحة المعلومات. لو المهمة محتاجة كلمتك في النص، هتقف عندها وتقولك.');
        return;
      }
      if (idea.kind === 'tts') {
        if (idea.id === 'voicejudge') {
          var line = String(f.line || '').trim(); if (!line) { done('اكتب سطر الاختبار'); return; }
          out.textContent = '⏳ بجهّز العيّنتين…';
          Promise.all([ttsLine(line, 'noura'), ttsLine(line, 'aisha')]).then(function (rs) {
            out.textContent = '🎧 اسمع واحكم بنفسك — الحكم حكم ودنك يا تيفا:';
            [['noura', 'نورة (للسطور الطويلة)'], ['aisha', 'عائشة (للسطور القصيرة)']].forEach(function (v, i) {
              var r = rs[i];
              if (r && r.ok && r.audio) {
                var a = el('audio'); a.controls = true; a.src = 'data:audio/mpeg;base64,' + r.audio; a.style.cssText = 'display:block;margin:6px 0;width:100%';
                out.appendChild(el('div', null, v[1])); out.appendChild(a);
              } else out.appendChild(el('div', null, v[1] + ': مش متأكد — التوليد فشل المرة دي، جرّب تاني'));
            });
          });
          return;
        }
        if (idea.id === 'podcast') {
          var ps = L.podcastScript(f.topic, f.script); if (!ps.ok) { done(ps.text); return; }
          out.textContent = '⏳ بجهّز الحلقة بصوت نورة وعائشة…';
          var chain = Promise.resolve();
          ps.lines.forEach(function (ln, i) {
            chain = chain.then(function () { return ttsLine(ln, ln.length <= 45 ? 'aisha' : 'noura'); }).then(function (r) {
              if (r && r.ok && r.audio) { var a = el('audio'); a.controls = true; a.src = 'data:audio/mpeg;base64,' + r.audio; a.style.cssText = 'display:block;margin:6px 0;width:100%'; out.appendChild(el('div', null, (i + 1) + '. ' + ln)); out.appendChild(a); }
              else out.appendChild(el('div', null, (i + 1) + '. ' + ln + ' — (الصوت فشل، النص موجود)'));
            });
          });
          chain.then(function () {
            var eps = load('podcasts', []); eps.push({ topic: f.topic || 'حلقة', at: Date.now(), lines: ps.lines.length }); store('podcasts', eps);
            out.appendChild(el('div', null, '🎙️ الحلقة جاهزة فوق (' + ps.lines.length + ' مقطع) واتسجلت في قائمة حلقاتك (' + eps.length + ').' + (ps.draft ? ' النص مسودة من زيكو — عدّله واعيد التوليد لو حابب.' : '')));
            busy(run, false);
          });
          return;
        }
      }
      // gen flows
      if (idea.id === 'crossword') {
        var cw = L.crossword(f.topic, Math.floor(Date.now() / 86400000));
        done(L.crosswordText(cw));
        var dl = el('button', 'ta22btn', 'نزّل نسخة للطباعة'); dl.onclick = function () { download('crossword.txt', new Blob([L.crosswordText(cw)], { type: 'text/plain;charset=utf-8' })); }; out.appendChild(dl);
        return;
      }
      if (idea.id === 'clipcost') { done(L.clipCost(f.secs, f.tries).text); return; }
      if (idea.id === 'engines') { done(L.engineRouting(f.shots).text); return; }
      if (idea.id === 'style') { done(L.styleGuide(f.likes).text); return; }
      if (idea.id === 'gifts') { done(L.giftIdeas(f.who, f.budget).text); return; }
      if (idea.id === 'paper') {
        out.textContent = '⏳ بجمع جريدتك…';
        webSearch('طقس ' + (f.city || 'القاهرة') + ' اليوم').then(function (res) {
          var w = res && res.results && res.results[0] ? (res.results[0].title + ' — ' + (res.results[0].snippet || '').slice(0, 140)) : 'مش متأكد من الطقس دلوقتي';
          var tasks = load('overnight', []).filter(function (x) { return x.status === 'queued'; }).length;
          done(L.newspaper({ weather: w, tasks: tasks ? tasks + ' مهمة ليلية في الانتظار' : 'مفيش مهام ليلية — ضيف من «مهمة قبل النوم»', decisions: 'راجع لوحة المعلومات لقراراتك المستنية' }));
          var dl2 = el('button', 'ta22btn', 'نزّل الجريدة للطباعة'); dl2.onclick = function () { download('morning-paper.txt', new Blob([out.textContent], { type: 'text/plain;charset=utf-8' })); }; out.appendChild(dl2);
        });
        return;
      }
      done('القدرة دي بتشتغل من زرارها المخصص في الكارت فوق.');
    } catch (e) { done('مش متأكد — حصل خطأ: ' + (e && e.message || e)); }
  }

  function buildQuizFlow(out, flow) {
    var qs = L.quizToday(); var picks = [null, null];
    var box = el('div'); box.style.marginTop = '8px';
    qs.forEach(function (q, qi) {
      box.appendChild(el('div', null, (qi + 1) + '. ' + q.q));
      var row = el('div'); row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
      q.opts.forEach(function (o) {
        var b = el('button', 'ta22btn', o[0]);
        b.onclick = function () { picks[qi] = o[1]; Array.prototype.forEach.call(row.children, function (x) { x.classList.remove('primary'); }); b.classList.add('primary'); if (picks[0] && picks[1]) { out.textContent = '❓ نتيجتك النهاردة:\n' + L.quizResult(picks) + '\n\nشاركها بلقطة شاشة لو حابب 📸'; store('quiz_' + new Date().toISOString().slice(0, 10), picks); } };
        row.appendChild(b);
      });
      box.appendChild(row);
    });
    flow.appendChild(box);
  }

  function buildDashFlow(out, flow) {
    var b = el('button', 'ta22btn primary', 'حدّث اللوحة'); b.style.marginTop = '8px';
    b.onclick = function () {
      var sv = load('savings', null), fl = load('flights', []), pd = load('pricedrop', []), ov = load('overnight', []), eps = load('podcasts', []);
      var lines = ['📊 لوحتك — ' + todayStr(), '• مهام ليلية في الانتظار: ' + ov.filter(function (x) { return x.status === 'queued'; }).length, '• رحلات بتتابعها: ' + fl.length, '• منتجات بتراقب سعرها: ' + pd.length, '• حلقات بودكاست: ' + eps.length];
      if (sv) lines.push('• هدف الادخار: ' + L.savingsPlan(sv.goal, sv.months, sv.spend).text.split('\n')[1]);
      lines.push('• أرقام قناة بطاطس: بتتحدث في تقرير ١٩:٠٠ اليومي', '• قرارات مستنية كلمتك: راجع تقرير الوكيل التنفيذي ٢١:٠٠');
      out.textContent = lines.join('\n');
    };
    flow.appendChild(b); b.onclick();
  }

  function buildTourFlow(out, flow) {
    var i = 0;
    var box = el('div'); box.style.cssText = 'border:1px solid var(--line,#2a3352);border-radius:12px;padding:12px;margin-top:8px';
    var t = el('strong'), d = el('div'); d.style.marginTop = '6px';
    var next = el('button', 'ta22btn primary', 'التالي ←');
    function show() { t.textContent = L.TOUR[i][0]; d.textContent = L.TOUR[i][1]; next.textContent = i === L.TOUR.length - 1 ? 'خلصت الجولة ✓' : 'التالي ← (' + (i + 1) + '/' + L.TOUR.length + ')'; }
    next.onclick = function () { if (i < L.TOUR.length - 1) { i++; show(); } else { out.textContent = '🪄 خلصت الجولة — جرّب أي قدرة من اللوحة دي دلوقتي.'; } };
    box.appendChild(t); box.appendChild(d); box.appendChild(next); flow.appendChild(box); show();
  }

  function buildPhotoFlow(idea, vals, out, flow) {
    var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.style.cssText = 'margin-top:8px;width:100%';
    flow.appendChild(el('label', null, idea.id === 'game' ? 'ارفع سيلفي (اختياري — من غيره اللعبة بوش افتراضي)' : 'ارفع صورة الغرفة'));
    flow.appendChild(file);
    var imgData = '';
    file.onchange = function () {
      var f0 = file.files && file.files[0]; if (!f0) return;
      var rd = new FileReader(); rd.onload = function () { imgData = rd.result; out.textContent = '📷 الصورة اترفعت — اضغط «نفّذ»'; }; rd.readAsDataURL(f0);
    };
    if (idea.id === 'game') {
      var mk = el('button', 'ta22btn primary', 'اصنع اللعبة ونزّلها'); mk.style.marginTop = '8px';
      mk.onclick = function () {
        var html = L.gameHtml(vals.type, imgData);
        download('ziko-game.html', new Blob([html], { type: 'text/html;charset=utf-8' }));
        out.textContent = '🕹️ لعبتك جاهزة واتنزلت (ziko-game.html) — افتحها في أي متصفح والعب، وشاركها كملف.';
      };
      flow.appendChild(mk);
    }
    if (idea.id === 'room') {
      var go = el('button', 'ta22btn primary', 'ولّد تصور التصميم'); go.style.marginTop = '8px';
      go.onclick = function () {
        out.textContent = L.roomBrief(vals.style) + '\n\n⏳ بجهّز التصور البصري…';
        apiSearch({ action: 'image_gen', prompt: 'Interior design concept, ' + (vals.style || 'modern warm') + ' living room, photorealistic, wide angle, warm lighting' }).then(function (res) {
          if (res && res.ok && (res.image || res.url)) {
            var im = el('img'); im.src = res.url || ('data:image/png;base64,' + res.image); im.style.cssText = 'width:100%;border-radius:12px;margin-top:8px'; out.appendChild(im);
            out.appendChild(el('div', null, 'تصور تقريبي للستايل — التنفيذ الفعلي بمقاسات غرفتك الحقيقية.'));
          } else out.appendChild(el('div', null, 'مش متأكد — توليد الصورة ما نجحش المرة دي؛ الموجز فوق جاهز للتنفيذ اليدوي.'));
        });
      };
      flow.appendChild(go);
    }
  }

  // ---------- video processing (canvas + MediaRecorder, original audio kept) ----------
  function buildVideoFlow(idea, vals, out, run, flow) {
    var file = el('input'); file.type = 'file'; file.accept = 'video/*'; file.style.cssText = 'margin-top:8px;width:100%';
    flow.appendChild(el('label', null, 'ارفع الفيديو')); flow.appendChild(file);
    var vid = el('video'); vid.controls = true; vid.playsInline = true; vid.style.cssText = 'width:100%;border-radius:12px;margin-top:8px;display:none';
    flow.appendChild(vid);
    var proc = el('button', 'ta22btn primary', '🎬 نفّذ التأثير'); proc.style.marginTop = '8px';
    flow.appendChild(proc);
    var srcUrl = '';
    file.onchange = function () { var f0 = file.files && file.files[0]; if (!f0) return; srcUrl = URL.createObjectURL(f0); vid.src = srcUrl; vid.style.display = 'block'; out.textContent = '🎞️ الفيديو جاهز — اضغط «نفّذ التأثير» (المعالجة على جهازك، الصوت الأصلي بيتحفظ)'; };
    proc.onclick = function () {
      if (!srcUrl) { out.textContent = 'ارفع فيديو الأول'; return; }
      var style = idea.id === 'homemovie' ? 'vhs' : idea.id === 'snowstorm' ? 'snow' : String(vals.style || 'vhs').toLowerCase();
      if (style === 'ballet') { out.textContent = L.stylePromptPack('ballet'); return; }
      if (idea.id === 'bloopers') { runBloopers(vid, out, proc); return; }
      processVideo(vid, style, vals, out, proc);
    };
  }

  function processVideo(vid, style, vals, out, proc) {
    proc.disabled = true; out.textContent = '⏳ بيعالج على جهازك… (الفيديو بيتلعب مرة واحدة أثناء التسجيل)';
    var W = Math.min(720, vid.videoWidth || 720), H = Math.round(W * (vid.videoHeight || 1280) / (vid.videoWidth || 720));
    var canvas = el('canvas'); canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var stream = canvas.captureStream(30);
    var actx = null;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      var src = actx.createMediaElementSource(vid);
      var dest = actx.createMediaStreamDestination();
      src.connect(dest); src.connect(actx.destination);
      dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
    } catch (e) { /* video-only fallback, noted below */ }
    var mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm';
    var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
    var chunks = []; rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    var flakes = [];
    var snowN = style === 'snow' ? L.snowPlan(vals.density, vid.duration).flakes : style === 'festive' ? 90 : 0;
    for (var i = 0; i < snowN; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.5, s: 0.5 + Math.random() * 1.6, ph: Math.random() * 6.28 });
    var baseDate = Date.now() - 1000 * 60 * 60 * 24 * 365 * 30; // ~30 years back for VHS feel
    var stampText = String(vals.stamp || '');
    var raf = 0;
    function draw() {
      var t = vid.currentTime || 0;
      ctx.save();
      if (style === 'vhs') ctx.filter = 'saturate(0.75) contrast(1.05) brightness(1.03) sepia(0.18)';
      else if (style === 'festive') ctx.filter = 'saturate(1.25) contrast(1.08) brightness(1.05) sepia(0.12)';
      else if (style === 'snow') ctx.filter = 'saturate(0.92) brightness(1.02)';
      ctx.drawImage(vid, 0, 0, W, H);
      ctx.restore();
      if (style === 'vhs') {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        for (var y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
        for (var gI = 0; gI < 90; gI++) { ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.16) + ')'; ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
        if (Math.random() < 0.06) { var gy = Math.random() * H; ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(0, gy, W, 3 + Math.random() * 8); }
        ctx.font = 'bold ' + Math.max(15, W * 0.038) + 'px monospace'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 3;
        ctx.fillText('▶ PLAY', 14, 30);
        ctx.fillText(stampText || L.vhsStamp(baseDate, t), 14, H - 16);
        ctx.shadowBlur = 0;
      }
      if (snowN) {
        var ramp = Math.min(1, t / 5 + 0.25);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        flakes.forEach(function (fl, idx) {
          if (idx / flakes.length > ramp) return;
          fl.y += fl.s; fl.x += Math.sin(t * 1.4 + fl.ph) * 0.7;
          if (fl.y > H + 4) { fl.y = -4; fl.x = Math.random() * W; }
          ctx.beginPath(); ctx.arc(fl.x, fl.y, fl.r, 0, 6.29); ctx.fill();
        });
      }
      if (style === 'festive') { ctx.strokeStyle = 'rgba(255,210,63,0.9)'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, W - 8, H - 8); }
      if (!vid.ended && !vid.paused) raf = requestAnimationFrame(draw);
    }
    rec.onstop = function () {
      cancelAnimationFrame(raf);
      var blob = new Blob(chunks, { type: 'video/webm' });
      var url = URL.createObjectURL(blob);
      out.textContent = '✅ خلص — ' + (L.STYLES[style] ? L.STYLES[style].name : style) + ' (الصوت الأصلي محفوظ' + (actx ? '' : ' — ملحوظة: الصوت ما اتنقلش على الجهاز ده، الناتج صورة بس') + '):';
      var nv = el('video'); nv.controls = true; nv.src = url; nv.style.cssText = 'width:100%;border-radius:12px;margin-top:8px'; out.appendChild(nv);
      var dl = el('button', 'ta22btn primary', 'نزّل الفيديو'); dl.onclick = function () { download('ziko-' + style + '.webm', blob); }; out.appendChild(dl);
      proc.disabled = false;
    };
    vid.currentTime = 0;
    vid.play().then(function () { rec.start(250); draw(); }).catch(function () { out.textContent = 'مش متأكد — التشغيل اترفض، اضغط تشغيل على الفيديو الأول وبعدين نفّذ'; proc.disabled = false; });
    vid.onended = function () { try { rec.stop(); } catch (e) {} };
  }

  function runBloopers(vid, out, proc) {
    proc.disabled = true; out.textContent = '⏳ بحلّل الصوت وأدور على الوقفات المحرجة…';
    var actx;
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { out.textContent = 'مش متأكد — متصفحك ما بيدعمش تحليل الصوت هنا'; proc.disabled = false; return; }
    fetch(vid.src).then(function (r) { return r.arrayBuffer(); }).then(function (buf) { return actx.decodeAudioData(buf); }).then(function (audio) {
      var ch = audio.getChannelData(0), sr = audio.sampleRate, step = 0.1, win = Math.floor(sr * step), samples = [];
      for (var i = 0; i + win <= ch.length; i += win) { var sum = 0; for (var j = 0; j < win; j += 16) sum += ch[i + j] * ch[i + j]; samples.push(Math.sqrt(sum / (win / 16))); }
      var pauses = L.findPauses(samples, { threshold: 0.02, minDur: 0.6, step: step });
      var plan = L.blooperPlan(pauses);
      if (!plan.ok) { out.textContent = plan.text; proc.disabled = false; return; }
      out.textContent = plan.text + '\n\n⏳ بجمّع المسودة…';
      renderSegments(vid, plan.segments, out, proc);
    }).catch(function (e) { out.textContent = 'مش متأكد — تحليل الصوت فشل (' + (e && e.message || e) + ')'; proc.disabled = false; });
  }

  function renderSegments(vid, segs, out, proc) {
    var W = Math.min(720, vid.videoWidth || 720), H = Math.round(W * (vid.videoHeight || 1280) / (vid.videoWidth || 720));
    var canvas = el('canvas'); canvas.width = W; canvas.height = H; var ctx = canvas.getContext('2d');
    var stream = canvas.captureStream(30);
    try {
      var actx = new (window.AudioContext || window.webkitAudioContext)();
      var src = actx.createMediaElementSource(vid); var dest = actx.createMediaStreamDestination();
      src.connect(dest); src.connect(actx.destination);
      dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
    } catch (e) {}
    var rec = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 4000000 });
    var chunks = []; rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    var idx = 0, raf = 0;
    function draw() {
      ctx.drawImage(vid, 0, 0, W, H);
      var seg = segs[idx];
      if (seg) {
        ctx.font = 'bold ' + Math.max(18, W * 0.05) + 'px sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H - 64, W, 52);
        ctx.fillStyle = '#ffd23f'; ctx.fillText(seg.caption, W / 2, H - 28);
        if (vid.currentTime >= seg.to) { idx++; if (idx >= segs.length) { try { rec.stop(); } catch (e) {} vid.pause(); return; } vid.currentTime = segs[idx].from; }
      }
      raf = requestAnimationFrame(draw);
    }
    rec.onstop = function () {
      cancelAnimationFrame(raf);
      var blob = new Blob(chunks, { type: 'video/webm' });
      var url = URL.createObjectURL(blob);
      out.textContent = '🤣 مسودة الكواليس جاهزة (' + segs.length + ' لحظة) — راجعها قبل أي نشر:';
      var nv = el('video'); nv.controls = true; nv.src = url; nv.style.cssText = 'width:100%;border-radius:12px;margin-top:8px'; out.appendChild(nv);
      var dl = el('button', 'ta22btn primary', 'نزّل المسودة'); dl.onclick = function () { download('ziko-bloopers.webm', blob); }; out.appendChild(dl);
      proc.disabled = false;
    };
    vid.currentTime = segs[0].from;
    vid.play().then(function () { rec.start(250); draw(); }).catch(function () { out.textContent = 'مش متأكد — اضغط تشغيل على الفيديو الأول وبعدين نفّذ'; proc.disabled = false; });
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (drawer && !document.getElementById('ta72drawerSec')) {
      var sec = el('div'); sec.id = 'ta72drawerSec';
      sec.appendChild(el('strong', null, '💡 أفكار'));
      var b = el('button', 'ta22btn', '💡 أفكار — ٤٠ قدرة بضغطة واحدة');
      b.onclick = function () { openPanel(); };
      sec.appendChild(b); drawer.appendChild(sec);
    }
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta72 = L;
  window.__ta72open = openPanel;
})();
