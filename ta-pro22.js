// ta-google-link-v1 + ta-translate-v1 + ta-work-v1 + ta-survey-copilot-v1
// Google account link (OAuth consent on Google's own page), translation studio,
// AI work runner, survey co-pilot (Teva extension 2026-12-15 23:35 Cairo).
// No password storage, no automated password login. Survey boundary fixed:
// co-pilot only — judgment and submission stay Teva's.
(function () {
  'use strict';
  function tok() { try { return localStorage.getItem('zx_token') || localStorage.getItem('ta_token') || sessionStorage.getItem('ta_token') || ''; } catch (e) { return ''; } }
  async function api(path, body) {
    var r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    return r.json();
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  var css = [
    '.ta22panel{position:fixed;inset:0;z-index:60;background:rgba(5,8,16,.72);display:none;align-items:flex-end;justify-content:center}',
    '.ta22panel.open{display:flex}',
    '.ta22card{background:var(--panel,#12182b);color:var(--txt,#eef);width:100%;max-width:580px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px;border:1px solid var(--line,#2a3352)}',
    '.ta22card h3{margin:0 0 6px;font-size:18px}.ta22card p{font-size:13px;opacity:.85;line-height:1.6;white-space:pre-wrap}',
    '.ta22card input,.ta22card select,.ta22card textarea{width:100%;min-height:44px;margin:6px 0;padding:10px;border-radius:10px;border:1px solid var(--line,#2a3352);background:rgba(255,255,255,.05);color:inherit;font-size:16px;box-sizing:border-box}',
    '.ta22btn{min-height:44px;padding:10px 14px;border-radius:10px;border:1px solid var(--line,#2a3352);background:rgba(255,255,255,.07);color:inherit;cursor:pointer;font-size:14px;margin:4px 2px}',
    '.ta22btn.primary{background:#f5b301;color:#141414;font-weight:700;border-color:#f5b301}',
    '.ta22btn.danger{border-color:#e05252;color:#ff9a9a}',
    '.ta22row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.ta22item{border:1px solid var(--line,#2a3352);border-radius:12px;padding:10px;margin:8px 0}',
    '.ta22ok{color:#7ee2a0}.ta22bad{color:#ff9a9a}',
    '.ta22side{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '@media(max-width:520px){.ta22side{grid-template-columns:1fr}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function makePanel(id, title) {
    var wrap = el('div', 'ta22panel'); wrap.id = id;
    var card = el('div', 'ta22card');
    var head = el('div', 'ta22row');
    var h = el('h3', null, title); h.style.flex = '1';
    var x = el('button', 'ta22btn', '✕ إغلاق');
    x.onclick = function () { wrap.classList.remove('open'); };
    head.appendChild(h); head.appendChild(x);
    var body = el('div'); body.id = id + 'Body';
    card.appendChild(head); card.appendChild(body); wrap.appendChild(card);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
    document.body.appendChild(wrap);
    return { wrap: wrap, body: body };
  }
  var gP = makePanel('ta22google', '🔗 ربط حساب جوجل');
  var trP = makePanel('ta22translate', '🌍 استوديو الترجمة');
  var wkP = makePanel('ta22work', '🧑‍💻 منفّذ الشغل');
  var svP = makePanel('ta22survey', '📝 مساعد الاستبيانات');

  // ---------------- Google link ----------------
  var SCOPE_LABELS = {
    'https://www.googleapis.com/auth/youtube.upload': 'رفع يوتيوب',
    'https://www.googleapis.com/auth/youtube': 'يوتيوب كامل',
    'https://www.googleapis.com/auth/yt-analytics.readonly': 'تحليلات يوتيوب',
    'https://www.googleapis.com/auth/gmail.readonly': 'قراءة Gmail',
    'https://www.googleapis.com/auth/gmail.send': 'إرسال Gmail',
    'https://www.googleapis.com/auth/webmasters.readonly': 'ظهور البحث',
    'https://www.googleapis.com/auth/analytics.readonly': 'تحليلات GA4',
    'https://www.googleapis.com/auth/spreadsheets': 'جداول جوجل'
  };
  function scopeLabels(scopes) {
    return String(scopes || '').split(/\s+/).filter(Boolean).map(function (s) { return SCOPE_LABELS[s] || s.replace('https://www.googleapis.com/auth/', ''); });
  }
  var googlePollTimer = null;
  async function renderGoogle(pollLeft) {
    var b = gP.body;
    if (!pollLeft) b.innerHTML = '<p>بنفحص حالة الربط…</p>';
    var r = await api('/api/deploy', { action: 'google_status' }).catch(function () { return null; });
    if (r && r.ok && r.youtube) {
      b.innerHTML = '';
      b.appendChild(el('p', 'ta22ok', 'مربوط ✅ — حساب جوجل مربوط ويوتيوب جاهز للرفع.'));
      var labs = scopeLabels(r.scopes);
      if (labs.length) b.appendChild(el('p', null, 'الصلاحيات الممنوحة: ' + labs.join(' · ')));
      if (r.linkedAt) b.appendChild(el('p', null, 'وقت الربط: ' + new Date(r.linkedAt).toLocaleString('ar-EG')));
      var ref = el('button', 'ta22btn', '🔄 تحديث الحالة');
      ref.onclick = function () { renderGoogle(); };
      b.appendChild(ref);
      var rev = el('button', 'ta22btn danger', 'إلغاء الربط');
      var rmsg = el('p');
      rev.onclick = async function () {
        if (!confirm('تلغي ربط جوجل؟ زيكو هيفقد رفع يوتيوب لحد ما تربط تاني.')) return;
        var rr = await api('/api/deploy', { action: 'google_revoke' });
        rmsg.textContent = (rr && rr.note) || 'تم'; rmsg.className = 'ta22ok';
      };
      b.appendChild(rev); b.appendChild(rmsg);
      return;
    }
    if (!r || !r.ok) {
      b.innerHTML = '';
      b.appendChild(el('p', 'ta22bad', 'فحص الربط فشل — جرّب تاني.'));
      var rt = el('button', 'ta22btn', '🔄 إعادة الفحص');
      rt.onclick = function () { renderGoogle(); };
      b.appendChild(rt);
      return;
    }
    if (pollLeft > 0) {
      // Just returned from Google's consent page: keep re-checking until the
      // server confirms the stored token (usually the first check).
      b.innerHTML = '';
      b.appendChild(el('p', null, 'رجعت من موافقة جوجل — بنأكد الربط على السيرفر…'));
      googlePollTimer = setTimeout(function () { renderGoogle(pollLeft - 1); }, 2500);
      return;
    }
    b.innerHTML = '';
    b.appendChild(el('p', null, 'الربط بيتم بموافقة واحدة على صفحة جوجل نفسها — إنت بتسجّل دخولك عند جوجل، وزيكو ما بيشوفش كلمة سرك أبدًا. التوكن بيتحفظ مشفر على السيرفر وتقدر تلغيه أي وقت.'));
    if (!r.clientReady) {
      b.appendChild(el('p', null, 'خطوة إعداد لمرة واحدة (اختيارية، وقت ما تحب): فعّل YouTube Data API في Google Cloud واعمل OAuth client، وحط YT_CLIENT_ID وYT_CLIENT_SECRET في متغيرات Vercel. بعدها زرار الموافقة هيظهر هنا.'));
      return;
    }
    var gm = el('label', 'ta22row');
    var chk = el('input'); chk.type = 'checkbox'; chk.style.width = 'auto';
    gm.appendChild(chk); gm.appendChild(el('span', null, 'ضمّن Gmail (قراءة وإرسال) في نفس الموافقة'));
    b.appendChild(gm);
    var go = el('button', 'ta22btn primary', 'موافقة جوجل — اربط حسابي');
    var fb = el('div');
    go.onclick = async function () {
      go.disabled = true; go.textContent = 'بنجهّز رابط جوجل…';
      var a = await api('/api/deploy', { action: 'youtube_auth_url', gmail: chk.checked });
      go.disabled = false; go.textContent = 'موافقة جوجل — اربط حسابي';
      if (!(a && a.ok && a.url)) { fb.innerHTML = ''; fb.appendChild(el('p', 'ta22bad', (a && a.error) || 'رابط الموافقة فشل')); return; }
      // Same-tab navigation (TWA/WebView blocks popups). Fallback stays visible
      // if the navigation is blocked: tappable link + copy button.
      fb.innerHTML = '';
      fb.appendChild(el('p', null, 'بنودّيك لصفحة موافقة جوجل في نفس التبويب… لو ما اتحركتش، دوس الرابط ده:'));
      var lnk = el('a', null, '🔗 افتح موافقة جوجل'); lnk.href = a.url; lnk.style.cssText = 'display:block;font-weight:700;color:var(--accent,#ffc83c);padding:10px 0';
      fb.appendChild(lnk);
      var cp = el('button', 'ta22btn', '📋 نسخ رابط الموافقة');
      cp.onclick = function () { try { navigator.clipboard.writeText(a.url); cp.textContent = '✓ اتنسخ — الصقه في المتصفح'; } catch (e) { cp.textContent = 'النسخ فشل — دوس الرابط فوق'; } };
      fb.appendChild(cp);
      try { sessionStorage.setItem('ta_google_linking', '1'); } catch (e) {}
      setTimeout(function () { window.location.assign(a.url); }, 350);
    };
    b.appendChild(go); b.appendChild(fb);
    var ref2 = el('button', 'ta22btn', '🔄 تحديث الحالة');
    ref2.onclick = function () { renderGoogle(); };
    b.appendChild(ref2);
    b.appendChild(el('p', null, 'بعد الموافقة هترجع هنا وتلاقي «مربوط ✅» — التوكن بيتحفظ تلقائيًا، مفيش نسخ ولصق.'));
  }

  // ---------------- translation studio ----------------
  var trState = { parts: [], glossary: [] };
  async function renderTranslate() {
    var b = trP.body; b.innerHTML = '';
    var g = await api('/api/search', { action: 'glossary_get' });
    trState.glossary = (g && Array.isArray(g.glossary)) ? g.glossary : [];
    b.appendChild(el('p', null, 'ترجمة عربي↔إنجليزي وفصحى↔مصري بـGemini، مع مصطلحات ثابتة بتتطبق تلقائيًا (' + trState.glossary.length + ' مصطلح محفوظ).'));
    var row = el('div', 'ta22row');
    var from = el('select'), to = el('select');
    [['en', 'English'], ['ar', 'فصحى'], ['ar-eg', 'مصري'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español'], ['tr', 'Türkçe']].forEach(function (o) {
      var a = el('option', null, o[1]); a.value = o[0]; from.appendChild(a);
      var c = el('option', null, o[1]); c.value = o[0]; to.appendChild(c);
    });
    from.value = 'en'; to.value = 'ar';
    row.appendChild(from); row.appendChild(el('span', null, '←')); row.appendChild(to);
    b.appendChild(row);
    var src = el('textarea'); src.placeholder = 'الصق النص هنا (فقرات منفصلة = ترجمة دفعات)'; src.style.minHeight = '120px';
    b.appendChild(src);
    var go = el('button', 'ta22btn primary', 'ترجم');
    var out = el('div');
    go.onclick = async function () {
      out.innerHTML = '<p>بنترجم…</p>';
      var r = await api('/api/search', { action: 'translate', text: src.value, from: from.value, to: to.value, batch: true });
      if (!r || !r.ok) { out.innerHTML = '<p class="ta22bad">' + ((r && r.error) || 'فشل') + '</p>'; return; }
      trState.parts = r.parts || [];
      out.innerHTML = '';
      trState.parts.forEach(function (p, i) {
        var side = el('div', 'ta22side');
        var a = el('div', 'ta22item'); a.appendChild(el('strong', null, 'الأصل ' + (i + 1))); a.appendChild(el('p', null, p.src));
        var c = el('div', 'ta22item'); c.appendChild(el('strong', null, 'الترجمة')); var ta = el('textarea'); ta.value = p.dst; ta.oninput = function () { trState.parts[i].dst = ta.value; }; c.appendChild(ta);
        side.appendChild(a); side.appendChild(c); out.appendChild(side);
      });
      var ex = el('button', 'ta22btn', '📤 تصدير ملف');
      ex.onclick = async function () {
        var e = await api('/api/search', { action: 'translate_export', parts: trState.parts });
        out.appendChild(el('p', e && e.ok ? 'ta22ok' : 'ta22bad', e && e.ok ? '✓ اتصدّر: ' + e.url : 'التصدير فشل'));
      };
      out.appendChild(ex);
    };
    b.appendChild(go); b.appendChild(out);
    var gl = el('div', 'ta22item');
    gl.appendChild(el('strong', null, '📖 مصطلح ثابت جديد'));
    var gf = el('input'); gf.placeholder = 'المصطلح (مثال: retention)';
    var gt = el('input'); gt.placeholder = 'ترجمته الثابتة (مثال: الاحتفاظ بالمشاهد)';
    var gbtn = el('button', 'ta22btn', 'حفظ المصطلح');
    gbtn.onclick = async function () {
      var r = await api('/api/search', { action: 'glossary_put', add: [{ from: gf.value.trim(), to: gt.value.trim() }] });
      if (r && r.ok) { trState.glossary = Array.isArray(r.glossary) ? r.glossary : []; gbtn.textContent = '✓ اتحفظ (' + trState.glossary.length + ')'; }
    };
    gl.appendChild(gf); gl.appendChild(gt); gl.appendChild(gbtn);
    b.appendChild(gl);
  }

  // ---------------- work runner ----------------
  function renderWork() {
    var b = wkP.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'كلّف زيكو بمهمة شغل (ترجمة، محتوى، تنضيف بيانات، شغل مواقع): بيخطط وينفّذ بأدواته ويرجعلك بتقرير وملفات. الاستبيانات واختبارات التأهيل بره التنفيذ التلقائي — دي مساعد بس.'));
    var task = el('textarea'); task.placeholder = 'المهمة (مثال: ترجم النص ده للإنجليزي ولخّص الرابط ده)'; task.style.minHeight = '90px';
    var go = el('button', 'ta22btn primary', 'نفّذ المهمة');
    var out = el('div');
    go.onclick = async function () {
      out.innerHTML = '<p>بنخطط وننفّذ…</p>';
      var r = await api('/api/search', { action: 'work_run', task: task.value.trim() });
      if (!r || !r.ok) { out.innerHTML = '<p class="ta22bad">' + ((r && r.error) || 'فشل') + '</p>'; return; }
      out.innerHTML = '';
      out.appendChild(el('strong', null, '📋 الخطة: ' + (r.plan.title || '')));
      (r.results || []).forEach(function (x, i) {
        var d = el('div', 'ta22item');
        d.appendChild(el('strong', null, 'خطوة ' + (i + 1) + ' — ' + x.kind + (x.ok ? ' ✅' : ' ❌')));
        d.appendChild(el('p', null, (x.output || x.error || '').slice(0, 1500)));
        out.appendChild(d);
      });
      if (r.reportUrl) { var a = el('a', 'ta22btn', '📄 ملف التقرير'); a.href = r.reportUrl; a.target = '_blank'; out.appendChild(a); }
    };
    b.appendChild(task); b.appendChild(go); b.appendChild(out);
  }

  // ---------------- survey co-pilot ----------------
  function renderSurvey() {
    var b = svP.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'الصق سؤال الاستبيان واختياراته: زيكو بيترجم ويشرح ويحلل الاختيارات. الحكم والضغط على إرسال عليك إنت — مفيش إجابة تلقائية ولا إرسال تلقائي هنا.'));
    var q = el('textarea'); q.placeholder = 'نص السؤال'; q.style.minHeight = '80px';
    var opts = el('textarea'); opts.placeholder = 'الاختيارات (اختياري، كل اختيار في سطر)';
    var go = el('button', 'ta22btn primary', 'ترجم واشرح');
    var out = el('div');
    go.onclick = async function () {
      out.innerHTML = '<p>بنترجم ونشرح…</p>';
      var r = await api('/api/search', { action: 'survey_help', question: q.value.trim(), options: opts.value.trim() });
      if (!r || !r.ok) { out.innerHTML = '<p class="ta22bad">' + ((r && r.error) || 'فشل') + '</p>'; return; }
      out.innerHTML = '';
      var d = el('div', 'ta22item'); d.appendChild(el('p', null, r.help)); out.appendChild(d);
      out.appendChild(el('p', 'ta22ok', r.boundary || ''));
    };
    b.appendChild(q); b.appendChild(opts); b.appendChild(go); b.appendChild(out);
  }

  // ---------------- buttons ----------------
  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    var defs = [
      ['🔗 ربط جوجل', function () { gP.wrap.classList.add('open'); renderGoogle(); }],
      ['🌍 استوديو الترجمة', function () { trP.wrap.classList.add('open'); renderTranslate(); }],
      ['🧑‍💻 منفّذ الشغل', function () { wkP.wrap.classList.add('open'); renderWork(); }],
      ['📝 مساعد الاستبيانات', function () { svP.wrap.classList.add('open'); renderSurvey(); }]
    ];
    if (drawer) {
      var sec = el('div'); sec.id = 'ta22drawerSec';
      sec.appendChild(el('strong', null, '🔗 جوجل والشغل والترجمة'));
      defs.forEach(function (d) { var b = el('button', 'ta22btn', d[0]); b.onclick = d[1]; sec.appendChild(b); });
      drawer.appendChild(sec);
    }
  }
  function init() {
    addButtons();
    // Returning from Google's consent page (same-tab flow): reopen the panel
    // and re-check link status so «مربوط ✓» shows without hunting for it.
    try {
      if (sessionStorage.getItem('ta_google_linking')) {
        sessionStorage.removeItem('ta_google_linking');
        setTimeout(function () { gP.wrap.classList.add('open'); renderGoogle(16); }, 600);
      }
    } catch (e) {}
    // Returning to the app tab re-checks the link state while the panel is open.
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && gP.wrap.classList.contains('open')) renderGoogle();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta22 = { renderGoogle: renderGoogle, renderTranslate: renderTranslate, renderWork: renderWork, renderSurvey: renderSurvey, mark: 'ta-google-link-v3 ta-translate-v1 ta-work-v1 ta-survey-copilot-v1' };
})();
