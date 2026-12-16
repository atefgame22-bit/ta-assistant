// ta-pro36-v1 — 🏗️ صانع البرامج + استوديو التصميم والسوشيال + عدة الأمان
// الدفاعية + مساعد الاستبيانات (Teva 2026-12-16 02:31): Ziko builds BIG —
// complete multi-file web apps with in-app preview + export, design templates
// with PNG export, long-form content studio, social planner (publishing
// gated), defensive security tools (own systems only), survey co-pilot
// (Teva judges and submits — never auto-submit).
(function () {
  'use strict';
  var L = {};
  L.articleOutline = function (topic, kind) {
    var t = String(topic || '').trim() || 'الموضوع';
    if (kind === 'script') {
      return { title: t, sections: ['الخطاف (أول 3 ثواني): الحادثة نفسها', 'التأسيس: مين البطل وإيه اللي على المحك', 'التصعيد: 3 ضربات متتالية', 'التحول: المعلومة اللي تقلب كل حاجة', 'الذروة: لحظة القرار', 'النهاية: سؤال تعليق بخيارين + لوب'] };
    }
    return { title: t, sections: ['مقدمة: ليه الموضوع ده مهم دلوقتي', 'الخلفية: إيه اللي حصل قبل كده', 'التفاصيل: النقاط الأساسية بالأدلة', 'زوايا مختلفة: رأي ورأي مضاد', 'التطبيق العملي: القارئ يعمل إيه', 'خاتمة: الخلاصة والسؤال المفتوح'] };
  };
  L.socialWeek = function (topics) {
    var days = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
    var list = (topics || []).filter(Boolean);
    return days.map(function (d, i) {
      return { day: d, topic: list[i % Math.max(1, list.length)] || 'قصة جديدة', slots: ['09:00 إنتاج', '17:00 مراجعة وقياس', '19:00 نشر (بعد البوابات)'] };
    });
  };
  L.surveyExplain = function (q) {
    var s = String(q || '');
    var kind = /اختر|اختيار|أي من|which|select/i.test(s) ? 'سؤال اختيار' : /قيّم|درجة|rate|scale/i.test(s) ? 'سؤال تقييم' : /اشرح|ليه|لماذا|why|explain/i.test(s) ? 'سؤال شرح مفتوح' : 'سؤال عام';
    return { kind: kind, guidance: 'اقرأ السؤال كاملًا، حدّد المطلوب بالحرف، جاوب من تجربتك الحقيقية بس، وراجع قبل الإرسال. أنا أجهّز وأشرح وأنسخ — الحكم والإرسال عندك يا تيفا.' };
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  async function api(body) {
    var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401 && window.__taRelogin) { var ok = await window.__taRelogin(); if (ok) return api(body); }
    return j;
  }
  async function chatApi(prompt) {
    var r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok(), message: prompt }) });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401 && window.__taRelogin) { var ok = await window.__taRelogin(); if (ok) return chatApi(prompt); }
    return j.reply || j.text || j.answer || '';
  }
  function panel(id, title) {
    var wrap = el('div', 'ta22panel'); wrap.id = id;
    var card = el('div', 'ta22card');
    var head = el('div', 'ta22row'); var h = el('h3', null, title); h.style.flex = '1';
    var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { wrap.classList.remove('open'); };
    head.appendChild(h); head.appendChild(x); card.appendChild(head);
    var body = el('div'); card.appendChild(body); wrap.appendChild(card);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
    document.body.appendChild(wrap);
    return { wrap: wrap, body: body };
  }
  function field(parent, label, ph, area) {
    var w = el('div'); w.style.cssText = 'margin:6px 0';
    w.appendChild(el('label', null, label));
    var i = area ? el('textarea') : el('input');
    i.placeholder = ph || ''; i.style.cssText = 'width:100%' + (area ? ';min-height:64px' : '');
    w.appendChild(i); parent.appendChild(w); return i;
  }
  function outBox(parent) { var o = el('div'); o.style.cssText = 'font-size:14px;line-height:1.8;white-space:pre-wrap;margin-top:8px'; parent.appendChild(o); return o; }
  function download(name, text) {
    var a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name; a.click();
  }

  // ---------- 🏗️ app builder ----------
  var ap = panel('ta36apps', '🏗️ صانع البرامج — زيكو');
  ap.body.appendChild(el('p', null, 'أنا ببني برامج ويب كاملة متعددة الملفات (HTML/CSS/JS) من وصفك، وبعرضها شغالة هنا، وبحفظها في مكتبتي، وبصدّر ملفاتها.'));
  var aDesc = field(ap.body, 'وصف البرنامج', 'مثال: تطبيق متابعة مصاريف بالجنيه مع رسوم بيانية وحفظ محلي', true);
  var aOut = outBox(ap.body);
  var aFrame = el('iframe'); aFrame.style.cssText = 'width:100%;height:440px;border:1px solid #2a2e55;border-radius:12px;background:#fff;display:none';
  ap.body.appendChild(aFrame);
  var aFiles = el('div');
  ap.body.appendChild(aFiles);
  var currentApp = null;
  function showApp(app, preview) {
    currentApp = app;
    aFrame.srcdoc = preview; aFrame.style.display = 'block';
    aFiles.innerHTML = '';
    aFiles.appendChild(el('strong', null, '📁 ملفات «' + app.name + '»:'));
    app.files.forEach(function (f) {
      var b = el('button', 'ta22btn', '⬇️ ' + f.name);
      b.onclick = function () { download(f.name, f.content); };
      aFiles.appendChild(b);
    });
    var sv = el('button', 'ta22btn primary', '💾 احفظ في مكتبتي');
    sv.onclick = async function () { var r = await api({ action: 'app_save', app: app }); aOut.textContent = r && r.ok ? 'حفظته في مكتبتي ✓' : ('⚠️ ' + (r.error || 'فشل')); renderApps(); };
    aFiles.appendChild(sv);
  }
  var aGo = el('button', 'ta22btn primary', '🏗️ ابني البرنامج'); aGo.style.cssText = 'width:100%';
  aGo.onclick = async function () {
    aOut.textContent = 'ببني البرنامج…';
    var r = await api({ action: 'app_gen', desc: aDesc.value });
    if (!r || !r.ok) { aOut.textContent = '⚠️ ' + (r.error || 'فشل'); return; }
    if (!r.app) { aOut.textContent = '⚠️ البناء ما رجعش برنامج صالح — جرّب وصف أوضح.'; return; } aOut.textContent = 'بنيت «' + r.app.name + '» — ' + (Array.isArray(r.app.files) ? r.app.files.length : 0) + ' ملفات، شغال تحت 👇';
    showApp(r.app, r.preview);
  };
  ap.body.appendChild(aGo);
  ap.body.appendChild(el('h4', null, '📚 مكتبة برامجي'));
  var aLib = el('div'); ap.body.appendChild(aLib);
  async function renderApps() {
    var r = await api({ action: 'app_list' });
    aLib.innerHTML = '';
    if (!r || !r.ok) { aLib.textContent = '⚠️ ' + (r.error || 'فشل'); return; }
    (r.apps || []).forEach(function (a) {
      var c = el('div', 'ta22item');
      c.appendChild(el('div', null, a.name + (a.seed ? ' (بناء أساسي)' : '') + ' — ' + a.files.join('، ')));
      var b = el('button', 'ta22btn', '▶️ شغّل');
      b.onclick = function () { aFrame.srcdoc = a.preview; aFrame.style.display = 'block'; aOut.textContent = 'شغّلت «' + a.name + '» — جرّبه تحت.'; };
      c.appendChild(b); aLib.appendChild(c);
    });
  }

  // ---------- 🎨 design + content + social studio ----------
  var dp = panel('ta36studio', '🎨 استوديو التصميم والمحتوى — زيكو');
  dp.body.appendChild(el('h4', null, '🖼️ قوالب تصميم (تصدير PNG)'));
  var dCanvas = el('canvas'); dCanvas.width = 720; dCanvas.height = 1280; dCanvas.style.cssText = 'width:100%;max-width:300px;border-radius:12px;border:1px solid #2a2e55';
  dp.body.appendChild(dCanvas);
  var dText = field(dp.body, 'نص التصميم', 'حصل إيه؟');
  var dSub = field(dp.body, 'نص فرعي', 'بطاطس | حكايات');
  var dTpl = 'thumb', dCol = '#7c5cff';
  function drawDesign() {
    var x = dCanvas.getContext('2d');
    var g = x.createLinearGradient(0, 0, 720, 1280); g.addColorStop(0, dCol); g.addColorStop(1, '#0f1226');
    x.fillStyle = g; x.fillRect(0, 0, 720, 1280);
    x.fillStyle = 'rgba(255,255,255,.08)';
    for (var i = 0; i < 7; i++) { x.beginPath(); x.arc(100 + i * 90, 200 + (i % 3) * 260, 54, 0, 7); x.fill(); }
    x.textAlign = 'center'; x.fillStyle = '#fff';
    var t = dText.value || 'بطاطس', s = dSub.value || '';
    if (dTpl === 'thumb') { x.font = '900 118px system-ui'; x.fillText(t, 360, 620); x.font = '700 46px system-ui'; x.fillStyle = '#ffd93d'; x.fillText(s, 360, 1180); }
    else if (dTpl === 'poster') { x.font = '900 86px system-ui'; x.fillText(t, 360, 400); x.font = '400 42px system-ui'; x.fillText(s, 360, 520); x.fillStyle = '#ffd93d'; x.fillRect(160, 900, 400, 92); x.fillStyle = '#111'; x.font = '800 46px system-ui'; x.fillText('تابع القناة', 360, 962); }
    else { x.font = 'italic 700 66px system-ui'; x.fillText('«' + t + '»', 360, 620); x.font = '400 38px system-ui'; x.fillStyle = '#ffd93d'; x.fillText(s, 360, 720); }
  }
  var dRow = el('div'); dRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
  [['thumb', 'مصغرة'], ['poster', 'بوستر'], ['quote', 'اقتباس']].forEach(function (x2) { var b = el('button', 'ta22btn', x2[1]); b.onclick = function () { dTpl = x2[0]; drawDesign(); }; dRow.appendChild(b); });
  [['#7c5cff', 'بنفسجي'], ['#ff7b54', 'برتقالي'], ['#00b894', 'أخضر'], ['#0f3460', 'كحلي'], ['#b3123f', 'أحمر']].forEach(function (x2) { var b = el('button', 'ta22btn', x2[1]); b.onclick = function () { dCol = x2[0]; drawDesign(); }; dRow.appendChild(b); });
  dp.body.appendChild(dRow);
  dText.oninput = drawDesign; dSub.oninput = drawDesign;
  var dDl = el('button', 'ta22btn primary', '⬇️ نزّل التصميم PNG');
  dDl.onclick = function () { var a = el('a'); a.download = 'ziko-design.png'; a.href = dCanvas.toDataURL('image/png'); a.click(); };
  dp.body.appendChild(dDl);
  drawDesign();

  dp.body.appendChild(el('h4', null, '✍️ استوديو المحتوى الطويل'));
  var cTopic = field(dp.body, 'الموضوع', 'قصة الولد اللي باع كشكوله');
  var cKind = el('select'); cKind.style.cssText = 'width:100%;margin:6px 0';
  [['article', 'مقال'], ['script', 'سكريبت فيديو']].forEach(function (x2) { var o = el('option', null, x2[1]); o.value = x2[0]; cKind.appendChild(o); });
  dp.body.appendChild(cKind);
  var cOut = outBox(dp.body);
  var cGo = el('button', 'ta22btn primary', '✍️ اكتب المحتوى كاملًا');
  cGo.onclick = async function () {
    var outline = L.articleOutline(cTopic.value, cKind.value);
    cOut.textContent = 'بكتب…\nالهيكل:\n' + outline.sections.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n');
    var txt = await chatApi('اكتب ' + (cKind.value === 'script' ? 'سكريبت فيديو قصصي مصري كامل' : 'مقالًا عربيًا كاملًا') + ' عن «' + cTopic.value + '» بالهيكل ده بالحرف:\n' + outline.sections.join('\n') + '\nاكتب كل قسم بفقرات كاملة مفصلة (إجمالي 15-25 سطرًا على الأقل)، بصوت صانع يعرض شغله بالأدلة، واختم بسؤال تعليق بخيارين لو سكريبت.');
    cOut.textContent = txt || '⚠️ الكتابة فشلت — جرّب تاني';
  };
  dp.body.appendChild(cGo);
  var cDl = el('button', 'ta22btn', '⬇️ نزّل المحتوى');
  cDl.onclick = function () { download('ziko-content.txt', cOut.textContent); };
  dp.body.appendChild(cDl);

  dp.body.appendChild(el('h4', null, '📱 مخطط سوشيال الأسبوع'));
  var sTopics = field(dp.body, 'مواضيع الأسبوع (سطر لكل موضوع)', 'ساندوتش على الرصيف\nأول بكاء\nالميكانيكي', true);
  var sOut = outBox(dp.body);
  var sGo = el('button', 'ta22btn primary', '📱 ابنِ خطة الأسبوع');
  sGo.onclick = function () {
    var week = L.socialWeek(sTopics.value.split('\n').map(function (x2) { return x2.trim(); }).filter(Boolean));
    sOut.textContent = week.map(function (d) { return d.day + ': ' + d.topic + ' — ' + d.slots.join(' | '); }).join('\n') + '\nالنشر بعد بوابة أميليا 9+ وكلمة تيفا — التخطيط تجهيز بس.';
  };
  dp.body.appendChild(sGo);

  // ---------- 🛡️ defensive security toolkit ----------
  var sp = panel('ta36security', '🛡️ عدة أمان زيكو الدفاعية');
  sp.body.appendChild(el('p', null, 'أدوات دفاعية لأنظمتنا إحنا بس: فحص هيدرز، قوة كلمات مرور، كشف روابط تصيّد، وقائمة تصليب. صفر هجمات على أنظمة غيرنا.'));
  var hUrl = field(sp.body, 'رابط موقعنا للفحص', 'https://potato-platform.pages.dev'); hUrl.dir = 'ltr';
  var hOut = outBox(sp.body);
  var hGo = el('button', 'ta22btn primary', '🛡️ افحص الهيدرز');
  hGo.onclick = async function () {
    var r = await api({ action: 'headers_audit', url: hUrl.value });
    if (!r || !r.ok) { hOut.textContent = '⚠️ ' + (r.error || 'فشل'); return; }
    r.audit = r.audit || {}; hOut.textContent = 'النتيجة: ' + (r.audit.score || 0) + '/' + (r.audit.max || 0) + ' (' + (r.audit.pct || 0) + '%)\n' + (Array.isArray(r.audit.rows) ? r.audit.rows : []).map(function (x2) { return (x2.ok ? '✅ ' : '❌ ') + x2.label + (x2.value ? ' — ' + x2.value : ''); }).join('\n');
  };
  sp.body.appendChild(hGo);
  var pwIn = field(sp.body, 'جرّب قوة كلمة مرور (ما بتتسجلش)', 'اكتب كلمة للفحص بس'); pwIn.type = 'password';
  var pwOut = outBox(sp.body);
  var pwGo = el('button', 'ta22btn', '🔑 افحص القوة');
  pwGo.onclick = async function () { var r = await api({ action: 'security_tools', password: pwIn.value }); pwOut.textContent = r && r.password ? ('القوة: ' + r.password.score + '/10 — ' + r.password.label + (r.password.notes.length ? '\n' + r.password.notes.join('؛ ') : '')) : '⚠️ فشل'; pwIn.value = ''; };
  sp.body.appendChild(pwGo);
  var phUrl = field(sp.body, 'رابط مشبوه للفحص', 'https://…'); phUrl.dir = 'ltr';
  var phOut = outBox(sp.body);
  var phGo = el('button', 'ta22btn', '🎣 افحص الرابط');
  phGo.onclick = async function () { var r = await api({ action: 'security_tools', url: phUrl.value }); phOut.textContent = r && r.phishing ? ('المخاطر: ' + r.phishing.score + ' — ' + r.phishing.level + (r.phishing.flags.length ? '\n' + r.phishing.flags.join('؛ ') : '\nمفيش علامات خطر واضحة')) : '⚠️ فشل'; };
  sp.body.appendChild(phGo);
  var chkOut = outBox(sp.body);
  var chkGo = el('button', 'ta22btn', '📋 قائمة تصليب مواقعنا');
  chkGo.onclick = async function () { var r = await api({ action: 'security_tools' }); chkOut.textContent = r && r.checklist ? r.checklist.map(function (x2, i) { return (i + 1) + '. ' + x2; }).join('\n') : '⚠️ فشل'; };
  sp.body.appendChild(chkGo);

  // ---------- 📋 survey co-pilot ----------
  var vp = panel('ta36survey', '📋 مساعد الاستبيانات — زيكو');
  vp.body.appendChild(el('p', null, 'أنا بجهّز وأشرح وأنسخ وأصيغ مسودة — الحكم والإرسال عندك يا تيفا. صفر إرسال تلقائي وصفر حل اختبارات تأهيل.'));
  var vQ = field(vp.body, 'سؤال الاستبيان', 'الصق السؤال هنا', true);
  var vNotes = field(vp.body, 'ملاحظاتك/إجابتك بصوتك', 'قول رأيك ببساطة وأنا أصيغه', true);
  var vOut = outBox(vp.body);
  var vGo = el('button', 'ta22btn primary', '📋 اشرح وجهّز مسودة');
  vGo.onclick = async function () {
    var ex = L.surveyExplain(vQ.value);
    vOut.textContent = 'نوع السؤال: ' + ex.kind + '\n' + ex.guidance + '\nبصيغ مسودتك…';
    var txt = await chatApi('أنت مساعد استبيانات: اشرح السؤال ده ببساطة، وبعدين صيغ مسودة إجابة من ملاحظات المستخدم بالحرف من غير ما تضيف رأي من عندك. السؤال: ' + vQ.value + '\nملاحظات المستخدم: ' + (vNotes.value || '(لسه ما قالش)') + '\nاختم بسطر: راجع المسودة وعدّلها قبل ما ترسلها بنفسك.');
    vOut.textContent = 'نوع السؤال: ' + ex.kind + '\n' + ex.guidance + '\n\n' + (txt || '⚠️ الصياغة فشلت — جرّب تاني');
  };
  vp.body.appendChild(vGo);

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta36drawerSec')) return;
    var sec = el('div'); sec.id = 'ta36drawerSec';
    sec.appendChild(el('strong', null, '🏗️ صانع زيكو الكبير'));
    [['🏗️ صانع البرامج', function () { ap.wrap.classList.add('open'); renderApps(); }],
     ['🎨 استوديو التصميم والمحتوى', function () { dp.wrap.classList.add('open'); }],
     ['🛡️ عدة الأمان الدفاعية', function () { sp.wrap.classList.add('open'); }],
     ['📋 مساعد الاستبيانات', function () { vp.wrap.classList.add('open'); }]].forEach(function (x2) {
      var b = el('button', 'ta22btn', x2[0]); b.onclick = x2[1]; sec.appendChild(b);
    });
    drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta36 = L;
})();
