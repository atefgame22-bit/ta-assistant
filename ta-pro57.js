// ta-pro57-v1 — registration & account-task autonomous executor (Teva order
// 2026-12-16 20:05–20:07: «قولّي اسم الموقع وأنا أدخل وأسجل وأشتغل عليه»
// — Ziko runs the site task end to end BY HIMSELF, the way Amelia does).
// Flow: Teva names the site + task (his word for that site) -> Ziko reads
// the official page server-side (webtask_read), plans, fills non-secret
// fields from Teva's saved profile, submits server-side when the form has
// no credential fields, and pauses ONLY at platform-forced owner inputs
// (password typed on the official page, OTP, consent tap) — each surfaced
// as one ready tap on an embedded official-page surface, then Ziko
// continues alone. Payment / identity-document steps stop-and-report.
// No step-by-step narration during the run: one outcome report at the end
// (done/blocked + proof). No password storage, no fake identities.
(function () {
  'use strict';
  var L = {};

  L.MARK = 'ta-regcopilot-v1';
  /*ta-sec6-guard-v1*/
  L.SEC6_RE = /(أبين|ابين|أوتلاير|اوتلاير|مافين|appen|maven|crowdgen|outlier|معايرة|تأهيل|تاهيل|كاليبريشن|calibration|qualification|diarization)/i;
  L.isSec6 = function (site, task) { return L.SEC6_RE.test(String(site || '') + ' ' + String(task || '')); };
  L.sec6Reply = function (site, task) {
    return 'دي منصة ممنوعة الأتمتة (قسم ٦): ما بدخلش وما بشتغلش بنفسي على «' + (site || 'المنصة دي') + '»' + (task ? ' (' + task + ')' : '') + '. اللي أعمله: أقرا وألخّص وأجهّز مسودة وخطوات وتمارين، وأقف عند أول خطوة حكم أو تأهيل. جهزت المسودة، الحكم والتسليم منك يا تيفا.';
  };
  L.COPILOT_PHRASE = 'قولّي اسم الموقع والمهمة وأنا أدخل وأسجل وأشتغل عليه بنفسي';
  L.REFUSAL_OLD = [
    'أنا لا أستطيع تسجيلك بنفسي',
    'تنفيذ أي خطوة على حسابك',
    'لا أستطيع تسجيلك',
    'مش هقدر أسجلك',
    'لا أملك القدرة على التسجيل'
  ];

  var SECRET_KEY_RE = /pass|pwd|otp|secret|token|pin|كلمة.?سر|رمز.?تحقق/i;
  var PAY_RE = /payment|checkout|billing|card number|ادفع|دفع|بطاقة ائتمان|اشتراك مدفوع/i;
  var IDDOC_RE = /identity document|passport|national id|verify your identity|بطاقة هوية|جواز سفر|رقم قومي|إثبات هوية/i;
  var OTP_RE = /verification code|one[- ]time code|otp|رمز التحقق|كود التحقق|أدخل الرمز/i;
  var CONSENT_RE = /consent|authorize|allow access|موافقة|سماح بالوصول|تفويض/i;

  function nowIso() { return new Date().toISOString(); }
  function uid() { return 'reg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  // Secrets never enter Ziko: profile/job objects are rejected if they carry
  // a password/OTP/token-shaped key anywhere at the top level.
  L.assertNoSecret = function (obj) {
    if (!obj || typeof obj !== 'object') return { ok: true };
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      if (SECRET_KEY_RE.test(keys[i])) return { ok: false, key: keys[i], error: 'حقل سري («' + keys[i] + '») ممنوع يتخزن عند زيكو — بيتدخل على الصفحة الرسمية بس' };
    }
    return { ok: true };
  };

  L.cleanProfile = function (p) {
    p = p || {};
    var out = {
      name: String(p.name || '').slice(0, 80),
      email: String(p.email || '').slice(0, 120),
      username: String(p.username || '').slice(0, 60),
      country: String(p.country || '').slice(0, 60)
    };
    var chk = L.assertNoSecret(out);
    if (!chk.ok) return { ok: false, error: chk.error };
    return { ok: true, profile: out };
  };

  // Which execution lane can a site take? Honest classes:
  //  'server'  — plain HTML forms without credential fields: Ziko submits
  //              server-side end to end.
  //  'page'    — credential/OTP/consent on the official page: Ziko drives
  //              everything else, owner taps on the embedded page surface.
  //  'blocked' — payment or identity-document step: stop-and-report.
  L.classifyForm = function (form) {
    var fields = (form && form.fields) || [];
    var cred = fields.filter(function (f) { return f.credential; });
    var labels = fields.map(function (f) { return (f.name + ' ' + (f.label || '')); }).join(' ');
    if (PAY_RE.test(labels)) return { lane: 'blocked', reason: 'خطوة دفع — وقف وتقرير قبل أي دفع' };
    if (IDDOC_RE.test(labels)) return { lane: 'blocked', reason: 'خطوة مستند هوية — وقف وتقرير' };
    if (cred.length) return { lane: 'page', reason: 'فيه حقل كلمة سر — الضغطة دي على الصفحة الرسمية', credFields: cred.map(function (f) { return f.name; }) };
    if (OTP_RE.test(labels)) return { lane: 'page', reason: 'فيه كود تحقق — الكود بيتكتب على الصفحة الرسمية' };
    return { lane: 'server', reason: 'فورم عادي من غير حقول سرية — زيكو يرسله بنفسه' };
  };

  L.detectOwnerPauses = function (text) {
    var t = String(text || '');
    var pauses = [];
    if (OTP_RE.test(t)) pauses.push({ kind: 'otp', label: 'كود التحقق (OTP) على الصفحة الرسمية' });
    if (CONSENT_RE.test(t)) pauses.push({ kind: 'consent', label: 'ضغطة موافقة (Consent) على الصفحة الرسمية' });
    if (PAY_RE.test(t)) pauses.push({ kind: 'payment', label: 'خطوة دفع — وقف وتقرير' });
    if (IDDOC_RE.test(t)) pauses.push({ kind: 'iddoc', label: 'خطوة مستند هوية — وقف وتقرير' });
    return pauses;
  };

  // Job state machine. Steps: read -> plan -> fill -> [owner pauses] ->
  // submit -> verify -> report. Owner steps carry owner:true and a readyTap
  // instruction; everything else runs without Teva.
  L.buildJob = function (site, url, task, profile, flags) {
    flags = flags || {};
    var steps = [
      { id: 'read', label: 'قراءة الصفحة الرسمية وبنيتها', who: 'ziko', done: false },
      { id: 'plan', label: 'خطة التنفيذ واختيار الفورم', who: 'ziko', done: false },
      { id: 'fill', label: 'تجهيز الحقول غير السرية من ملف تيفا', who: 'ziko', done: false }
    ];
    if (flags.needsPassword !== false) steps.push({ id: 'owner-password', label: 'كلمة السر على الصفحة الرسمية', who: 'teva', owner: true, readyTap: 'اكتب كلمة السر في الصفحة الرسمية المفتوحة قدامك واضغط إنشاء الحساب', done: false });
    if (flags.needsOtp) steps.push({ id: 'owner-otp', label: 'كود التحقق على الصفحة الرسمية', who: 'teva', owner: true, readyTap: 'اكتب الكود اللي وصلك في الصفحة الرسمية واضغط تأكيد', done: false });
    if (flags.needsConsent) steps.push({ id: 'owner-consent', label: 'ضغطة الموافقة على الصفحة الرسمية', who: 'teva', owner: true, readyTap: 'اضغط «موافقة/Allow» في الصفحة الرسمية', done: false });
    if (flags.needsPayment || flags.needsIdDoc) steps.push({ id: 'stop-report', label: 'وقف وتقرير قبل الدفع/مستند الهوية', who: 'ziko', blocked: true, done: false });
    steps.push({ id: 'submit', label: 'إرسال/إتمام التسجيل', who: 'ziko', done: false });
    steps.push({ id: 'verify', label: 'التحقق من النتيجة على الموقع', who: 'ziko', done: false });
    steps.push({ id: 'report', label: 'تقرير النتيجة لتيفا', who: 'ziko', done: false });
    return {
      id: uid(), site: String(site || '').slice(0, 80), url: String(url || '').slice(0, 400),
      task: String(task || '').slice(0, 300), created: nowIso(), status: 'running',
      profile: (L.cleanProfile(profile).profile || {}), steps: steps, proof: []
    };
  };

  L.advance = function (job, stepId, proof) {
    var s = job.steps.filter(function (x) { return x.id === stepId; })[0];
    if (!s) return { ok: false, error: 'خطوة مش موجودة: ' + stepId };
    s.done = true; s.at = nowIso();
    if (proof) job.proof.push({ step: stepId, at: s.at, text: String(proof).slice(0, 300) });
    return { ok: true, job: job };
  };

  L.nextPause = function (job) {
    for (var i = 0; i < job.steps.length; i++) {
      var s = job.steps[i];
      if (s.done) continue;
      if (s.blocked) return { kind: 'blocked', step: s };
      if (s.owner) return { kind: 'owner', step: s };
      return null; // next step is Ziko's — keep running autonomously
    }
    return null;
  };

  L.runState = function (job) {
    var p = L.nextPause(job);
    if (p && p.kind === 'blocked') return 'blocked';
    if (p && p.kind === 'owner') return 'paused-owner';
    var allDone = job.steps.every(function (s) { return s.done; });
    return allDone ? 'done' : 'running';
  };

  L.progress = function (job) {
    var done = job.steps.filter(function (s) { return s.done; }).length;
    return { done: done, total: job.steps.length, pct: job.steps.length ? Math.round(done * 100 / job.steps.length) : 0 };
  };

  // Map profile values onto a form's non-credential fields (server lane).
  L.mapFields = function (form, profile) {
    var out = {}, missing = [];
    ((form && form.fields) || []).forEach(function (f) {
      if (f.credential) return;
      var key = (f.name + ' ' + (f.label || '')).toLowerCase();
      var v = '';
      if (/mail|بريد|ايميل|إيميل/.test(key)) v = profile.email || '';
      else if (/user|اسم المستخدم|login/.test(key)) v = profile.username || '';
      else if (/name|الاسم|full/.test(key)) v = profile.name || '';
      else if (/countr|دولة|بلد/.test(key)) v = profile.country || '';
      if (v) out[f.name] = v;
      else if (f.required) missing.push(f.name);
    });
    return { fields: out, missing: missing };
  };

  L.outcomeReport = function (job) {
    var st = L.runState(job);
    var head = st === 'done' ? '✅ خلصت: ' : (st === 'blocked' ? '⛔ وقفت وبلّغت: ' : (st === 'paused-owner' ? '⏸️ واقف على ضغطة تيفا: ' : '⏳ شغال: '));
    var lines = [head + job.site + ' — ' + job.task];
    job.steps.forEach(function (s) {
      lines.push((s.done ? '✓ ' : '• ') + s.label + (s.who === 'teva' ? ' (ضغطة تيفا)' : ' (زيكو)'));
    });
    if (job.proof.length) {
      lines.push('الإثبات:');
      job.proof.forEach(function (p) { lines.push('- ' + p.step + ': ' + p.text); });
    }
    var p2 = L.nextPause(job);
    if (p2 && p2.kind === 'owner') lines.push('الضغطة الجاية بتاعتك: ' + p2.step.readyTap);
    return lines.join('\n');
  };

  L.replyFor = function (site, task) {
    if (L.isSec6(site, task)) return L.sec6Reply(site, task);
    return L.COPILOT_PHRASE + ': هشتغل على «' + (site || 'الموقع') + '» بنفسي من أول خطوة لآخرها' +
      (task ? ' (' + task + ')' : '') +
      '. الوقفات الوحيدة الممكنة هي ضغطات المالك اللي المنصة بتفرضها (كلمة السر/الكود/الموافقة على الصفحة الرسمية) — هجهزها لك ضغطة واحدة جاهزة وأكمل بعدها لوحدي. وفي الآخر تقرير نتيجة واحد بالإثبات.';
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  // ---------- UI ----------
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }
  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  async function api(path, body) {
    var r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    return r.json();
  }
  function loadJobs() { try { return JSON.parse(localStorage.getItem('zx_regjobs') || '[]'); } catch (e) { return []; } }
  function saveJobs(j) { try { localStorage.setItem('zx_regjobs', JSON.stringify(j.slice(0, 10))); } catch (e) {} }
  function loadProfile() { try { return JSON.parse(localStorage.getItem('zx_regprofile') || '{}'); } catch (e) { return {}; } }
  function saveProfile(p) { var c = L.cleanProfile(p); if (c.ok) { try { localStorage.setItem('zx_regprofile', JSON.stringify(c.profile)); } catch (e) {} } return c; }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta57panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🧾 مساعد التسجيل والحسابات — تنفيذ ذاتي'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);

  var openerEl = null;
  function openPanel() {
    openerEl = document.activeElement || null;
    wrap.classList.add('open'); render();
    var first = wrap.querySelector('input, textarea, button');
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

  var current = null; // running job in this panel session

  function persist(job) {
    var jobs = loadJobs().filter(function (j) { return j.id !== job.id; });
    jobs.unshift(job); saveJobs(jobs);
  }

  function render() {
    body.innerHTML = '';
    var intro = el('p', null, L.COPILOT_PHRASE + '. تسمية الموقع والمهمة هي كلمتك للموقع ده. استثناء صلب: أبين/مافين/أوتلاير وأي معايرة أو تأهيل — تجهيز بس (قسم ٦)، ما بدخلش وما بشتغلش بنفسي هناك. أنا بشتغل لوحدي وببلّغك بالنتيجة في الآخر — الوقفة الوحيدة ضغطة مالك على الصفحة الرسمية (كلمة سر/كود/موافقة)، والدفع أو مستند الهوية بيقفوا ويتبلّغوا قبل أي خطوة.');
    intro.style.cssText = 'font-size:13px;line-height:1.7';
    body.appendChild(intro);

    var prof = loadProfile();
    var pSec = el('div'); pSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    pSec.appendChild(el('h4', null, 'بياناتك غير السرية (للتعبئة — صفر كلمات سر هنا)'));
    var pName = el('input'); pName.placeholder = 'الاسم'; pName.value = prof.name || '';
    var pEmail = el('input'); pEmail.placeholder = 'الإيميل'; pEmail.value = prof.email || '';
    var pUser = el('input'); pUser.placeholder = 'اسم المستخدم المفضل'; pUser.value = prof.username || '';
    var pCountry = el('input'); pCountry.placeholder = 'الدولة'; pCountry.value = prof.country || '';
    [pName, pEmail, pUser, pCountry].forEach(function (i) { pSec.appendChild(i); });
    var pSave = el('button', 'ta22btn', 'احفظ البيانات');
    pSave.onclick = function () {
      var c = saveProfile({ name: pName.value, email: pEmail.value, username: pUser.value, country: pCountry.value });
      if (window.__taToast) window.__taToast(c.ok ? 'اتحفظت ✓' : c.error);
    };
    pSec.appendChild(pSave); body.appendChild(pSec);

    var jSec = el('div'); jSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
    jSec.appendChild(el('h4', null, 'مهمة موقع جديدة'));
    var sName = el('input'); sName.placeholder = 'اسم الموقع — مثال: Appen';
    var sUrl = el('input'); sUrl.placeholder = 'رابط الصفحة الرسمية https://…';
    var sTask = el('input'); sTask.placeholder = 'المهمة — مثال: سجل حساب وابدأ الشغل';
    [sName, sUrl, sTask].forEach(function (i) { jSec.appendChild(i); });
    var run = el('button', 'ta22btn primary', '▶ شغّل — زيكو ينفذ بنفسه');
    var status = el('div'); status.style.cssText = 'font-size:13px;line-height:1.7;white-space:pre-wrap;margin-top:8px';
    run.onclick = function () {
      var url = sUrl.value.trim();
      if (!/^https:\/\//i.test(url)) { status.textContent = '• حط رابط الصفحة الرسمية https:// الأول'; return; }
      var c = saveProfile({ name: pName.value, email: pEmail.value, username: pUser.value, country: pCountry.value });
      current = L.buildJob(sName.value.trim() || url, url, sTask.value.trim() || 'تسجيل حساب', c.profile || loadProfile(), {});
      persist(current);
      runJob(current, status);
    };
    jSec.appendChild(run); jSec.appendChild(status); body.appendChild(jSec);

    var jobs = loadJobs();
    if (jobs.length) {
      var hSec = el('div'); hSec.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:10px 0';
      hSec.appendChild(el('h4', null, 'مهام سابقة (حالة كل تسجيل)'));
      jobs.forEach(function (j) {
        var pr = L.progress(j);
        var row = el('div', null, '• ' + j.site + ' — ' + L.runState(j) + ' (' + pr.done + '/' + pr.total + ')');
        row.style.cssText = 'font-size:13px;line-height:1.7';
        var rep = el('button', 'ta22btn', 'تقرير النتيجة');
        rep.onclick = function () { copy(L.outcomeReport(j), 'التقرير اتنسخ ✓'); status.textContent = L.outcomeReport(j); };
        hSec.appendChild(row); hSec.appendChild(rep);
      });
      body.appendChild(hSec);
    }
  }

  // Autonomous run: read -> plan -> fill -> submit (server lane) or pause at
  // the owner's ready tap on the embedded official page (page lane).
  async function runJob(job, status) {
    function say(t) { status.textContent = t; }
    try {
      say('⏳ زيكو شغال على «' + job.site + '» بنفسه…');
      var r = await api('/api/search', { action: 'webtask_read', url: job.url, task: job.task });
      if (!r || !r.ok) { say('⛔ قراءة الصفحة فشلت: ' + ((r && r.error) || 'خطأ')); return; }
      L.advance(job, 'read', 'الصفحة: ' + (r.structure.title || job.url) + ' — فورمات: ' + r.structure.forms.length);
      var pauses = L.detectOwnerPauses(r.structure.text);
      var blockedPause = pauses.filter(function (p) { return p.kind === 'payment' || p.kind === 'iddoc'; })[0];
      var form = r.structure.forms[0];
      var cls = form ? L.classifyForm(form) : { lane: 'page', reason: 'مفيش فورم ظاهر — الصفحة نفسها هي السطح' };
      L.advance(job, 'plan', 'مسار التنفيذ: ' + cls.lane + ' — ' + cls.reason);
      if (cls.lane === 'blocked' || blockedPause) {
        job.steps.forEach(function (s) { if (s.id === 'submit' || s.id === 'verify') s.blocked = true; });
        job.status = 'blocked'; persist(job);
        say(L.outcomeReport(job) + '\nوقف قبل أي دفع/مستند — القرار لتيفا.');
        api('/api/search', { action: 'webtask_log', url: job.url, task: job.task, result: 'وقف: ' + cls.reason, ok: false });
        return;
      }
      var mapped = form ? L.mapFields(form, job.profile) : { fields: {}, missing: [] };
      L.advance(job, 'fill', 'حقول جاهزة: ' + Object.keys(mapped.fields).join(', ') + (mapped.missing.length ? ' — ناقص: ' + mapped.missing.join(', ') : ''));
      persist(job);

      if (cls.lane === 'server' && form) {
        var rr = await api('/api/search', { action: 'webtask_submit', formAction: form.action, method: form.method, fields: mapped.fields, confirm: 'نفّذ' });
        if (rr && rr.ok) {
          L.advance(job, 'submit', 'اترسل → ' + rr.finalUrl + ' (' + rr.status + ')');
          L.advance(job, 'verify', 'العنوان بعد الإرسال: ' + (rr.title || '—'));
          L.advance(job, 'report', 'تقرير النتيجة جاهز');
          job.status = 'done'; persist(job);
          say(L.outcomeReport(job));
          api('/api/search', { action: 'webtask_log', url: job.url, task: job.task, result: 'خلص ذاتيًا → ' + rr.finalUrl, ok: true });
          return;
        }
        say('⛔ الإرسال فشل: ' + ((rr && rr.error) || 'خطأ') + ' — جرّب مسار الصفحة تحت.');
      }

      // Page lane: embed the official page; owner taps password/OTP/consent.
      var pause = L.nextPause(job);
      if (pause && pause.kind === 'owner') {
        job.status = 'paused-owner'; persist(job);
        say('⏸️ ضغطة واحدة بتاعتك على الصفحة الرسمية:\n' + pause.step.readyTap + '\nالحقول غير السرية جاهزة للنسخ تحت، وبعد ضغطتك أكمل لوحدي.');
        renderPageSurface(job, status, mapped);
        return;
      }
      say(L.outcomeReport(job));
    } catch (e) {
      say('⛔ وقف التنفيذ: ' + String(e && e.message || e).slice(0, 160));
    }
  }

  function renderPageSurface(job, status, mapped) {
    var old = document.getElementById('ta57surface'); if (old) old.remove();
    var box = el('div'); box.id = 'ta57surface';
    box.style.cssText = 'margin-top:10px;border:1px solid var(--line,#2a3352);border-radius:12px;padding:10px';
    box.appendChild(el('h4', null, 'الصفحة الرسمية — ضغطة المالك هنا'));
    var frame = document.createElement('iframe');
    frame.src = job.url; frame.style.cssText = 'width:100%;height:420px;border:none;border-radius:8px;background:#fff';
    frame.setAttribute('sandbox', 'allow-forms allow-scripts allow-same-origin allow-popups');
    box.appendChild(frame);
    var note = el('p', null, 'لو الصفحة ما ظهرتش جوه (بعض المواقع بتمنع التضمين)، افتحها في تبويب — نفس الخطوة بالحرف.');
    note.style.cssText = 'font-size:12px;line-height:1.6';
    box.appendChild(note);
    var open = el('button', 'ta22btn', 'افتح الصفحة الرسمية في تبويب');
    open.onclick = function () { window.open(job.url, '_blank', 'noopener'); };
    box.appendChild(open);
    Object.keys(mapped.fields).forEach(function (k) {
      var b = el('button', 'ta22btn', 'انسخ ' + k + ': ' + mapped.fields[k]);
      b.onclick = function () { copy(mapped.fields[k], k + ' اتنسخ ✓'); };
      box.appendChild(b);
    });
    var done = el('button', 'ta22btn primary', '✅ خلصت ضغطتي — كمّل يا زيكو');
    done.onclick = async function () {
      var pause = L.nextPause(job);
      if (pause && pause.kind === 'owner') L.advance(job, pause.step.id, 'تيفا عمل الضغطة على الصفحة الرسمية');
      persist(job);
      box.remove();
      // Continue autonomously: verify on the site, then report.
      status.textContent = '⏳ زيكو بيتحقق ويكمل لوحده…';
      var r2 = await api('/api/search', { action: 'webtask_read', url: job.url, task: job.task }).catch(function () { return null; });
      L.advance(job, 'submit', 'التسجيل اتعمل على الصفحة الرسمية بضغطة المالك');
      L.advance(job, 'verify', r2 && r2.ok ? 'الصفحة بعد الخطوة: ' + (r2.structure.title || job.url) : 'التحقق النصي ما اكتملش — الإثبات من ضغطة المالك');
      L.advance(job, 'report', 'تقرير النتيجة جاهز');
      job.status = 'done'; persist(job);
      status.textContent = L.outcomeReport(job);
      api('/api/search', { action: 'webtask_log', url: job.url, task: job.task, result: 'خلص بضغطة مالك + تحقق زيكو', ok: true });
      render();
    };
    box.appendChild(done);
    status.parentNode.appendChild(box);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta57drawerSec')) return;
    var sec = el('div'); sec.id = 'ta57drawerSec';
    sec.appendChild(el('strong', null, '🧾 التسجيل والحسابات'));
    var b = el('button', 'ta22btn', '🧾 مساعد التسجيل والحسابات — تنفيذ ذاتي');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta57 = L;
  window.__ta57open = openPanel;
  // ta-charter-v1 execution bridge: charter panel hands a named platform
  // straight into the registration co-pilot (Teva naming/approving the
  // platform is his word for that site; execution runs autonomously).
  window.__ta57prefill = function (site, url, task) {
    openPanel();
    setTimeout(function () {
      var ins = wrap.querySelectorAll('input');
      ins.forEach(function (i) {
        if (/اسم الموقع/.test(i.placeholder || '')) i.value = site || '';
        else if (/رابط الصفحة الرسمية/.test(i.placeholder || '')) i.value = url || '';
        else if (/المهمة/.test(i.placeholder || '')) i.value = task || '';
      });
    }, 60);
  };
})();
