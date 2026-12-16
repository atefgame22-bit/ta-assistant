// ta-cicd-v1 + ta-slack-v1 + ta-pipewrite-v1 + ta-vulnsched-v1 — opened
// permissions panel (Teva «افتحي», 2026-12-16): CI/CD deploy logs, Slack
// notifications, pipeline writes log, scheduled OSV scan state.
(function () {
  'use strict';
  function tok() { try { return localStorage.getItem('zx_token') || localStorage.getItem('ta_token') || sessionStorage.getItem('ta_token') || ''; } catch (e) { return ''; } }
  async function api(body, _retried) {
    var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401 && !_retried && window.__taRelogin) {
      var ok = await window.__taRelogin();
      if (ok) return api(body, true);
      j.error = 'سجّل دخولك تاني عشان تكمل — اللي كتبته محفوظ في مكانه';
    }
    return j;
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function makePanel(id, title) {
    var wrap = el('div', 'ta22panel'); wrap.id = id;
    var card = el('div', 'ta22card');
    var head = el('div', 'ta22row'); var h = el('h3', null, title); h.style.flex = '1';
    var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { wrap.classList.remove('open'); };
    head.appendChild(h); head.appendChild(x);
    var body = el('div'); body.id = id + 'Body';
    card.appendChild(head); card.appendChild(body); wrap.appendChild(card);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
    document.body.appendChild(wrap);
    return { wrap: wrap, body: body };
  }
  function errP(b, r) { b.appendChild(el('p', 'ta22bad', (r && r.error) || 'فشل — جرّب تاني')); }
  function secTitle(b, t) { var h = el('h4', null, t); h.style.margin = '14px 0 6px'; b.appendChild(h); }

  var P = makePanel('ta25perms', '🔓 سجلات النشر والأذونات');

  function render() {
    var b = P.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'الصلاحيات المفتوحة بأمر تيفا: سجلات نشر GitHub (قراءة)، إشعارات Slack، كتابات خط الإنتاج المقيدة، وفحص ثغرات مجدول. النشر نفسه ببواباته زي ما هو.'));

    // ---- CI/CD runs ----
    secTitle(b, '🚀 سجلات النشر (GitHub Actions)');
    var runsBox = el('div'); b.appendChild(runsBox);
    var logBox = el('div'); b.appendChild(logBox);
    var refresh = el('button', 'ta22btn primary', '🔄 حدّث التشغيلات');
    refresh.onclick = loadRuns; b.appendChild(refresh);
    async function loadRuns() {
      runsBox.innerHTML = 'جاري التحميل…'; logBox.innerHTML = '';
      var r = await api({ action: 'cicd_runs' });
      runsBox.innerHTML = '';
      if (!r.ok) return errP(runsBox, r);
      (r.runs || []).forEach(function (run) {
        var row = el('div', 'ta22row');
        var icon = run.conclusion === 'success' ? '✅' : run.conclusion === 'failure' ? '❌' : run.status === 'in_progress' ? '⏳' : '⚪';
        var label = el('span', null, icon + ' ' + (run.commit || run.name) + ' · ' + run.sha + ' · ' + String(run.at || '').slice(0, 16).replace('T', ' '));
        label.style.flex = '1'; label.style.fontSize = '13px';
        var lb = el('button', 'ta22btn', '📜 السجل');
        lb.onclick = async function () {
          logBox.innerHTML = 'جاري جلب السجل…';
          var lr = await api({ action: 'cicd_log', runId: run.id });
          logBox.innerHTML = '';
          if (!lr.ok) return errP(logBox, lr);
          var pre = el('pre'); pre.textContent = lr.log || '';
          pre.style.cssText = 'white-space:pre-wrap;word-break:break-word;font-size:11px;max-height:300px;overflow:auto;background:#0003;padding:8px;border-radius:8px;direction:ltr;text-align:left';
          logBox.appendChild(el('p', null, 'المهمة: ' + (lr.job || '') + ' — ' + (lr.conclusion || '')));
          logBox.appendChild(pre);
        };
        row.appendChild(label); row.appendChild(lb); runsBox.appendChild(row);
      });
      if (!(r.runs || []).length) runsBox.appendChild(el('p', null, 'مفيش تشغيلات لسه'));
    }
    loadRuns();

    // ---- Slack ----
    secTitle(b, '💬 إشعارات Slack');
    var slackBox = el('div'); b.appendChild(slackBox);
    async function loadSlack() {
      slackBox.innerHTML = 'جاري التحميل…';
      var r = await api({ action: 'slack_settings' });
      slackBox.innerHTML = '';
      if (!r.ok) return errP(slackBox, r);
      slackBox.appendChild(el('p', null, r.configured ? '✅ رابط Slack محفوظ مشفر على السيرفر — الإشعارات بتروح Slack مع الغرفة وتيليجرام.' : 'لسه مش مربوط. الصق رابط الـWebhook من إعدادات Slack عندك (Incoming Webhooks) — بيتحفظ مشفر ومش بيظهر تاني.'));
      var inp = el('input'); inp.type = 'password'; inp.placeholder = 'https://hooks.slack.com/services/…'; inp.style.width = '100%'; inp.autocomplete = 'off';
      var save = el('button', 'ta22btn primary', '💾 حفظ الرابط');
      save.onclick = async function () {
        var sr = await api({ action: 'slack_settings', url: inp.value });
        inp.value = '';
        if (!sr.ok) return errP(slackBox, sr);
        loadSlack();
      };
      var test = el('button', 'ta22btn', '📨 إرسال اختباري');
      test.onclick = async function () {
        var tr = await api({ action: 'slack_test' });
        slackBox.appendChild(el('p', tr.ok ? null : 'ta22bad', tr.ok ? '✅ وصلت رسالة الاختبار لـSlack' : (tr.error || 'الاختبار فشل')));
      };
      var clr = el('button', 'ta22btn', '🗑️ مسح الرابط');
      clr.onclick = async function () { await api({ action: 'slack_settings', clear: true }); loadSlack(); };
      slackBox.appendChild(inp); slackBox.appendChild(save); slackBox.appendChild(test); if (r.configured) slackBox.appendChild(clr);
    }
    loadSlack();

    // ---- Pipeline writes ----
    secTitle(b, '🏭 كتابات خط الإنتاج');
    b.appendChild(el('p', null, 'خط الإنتاج بيكتب حالة القصص والتعليق قبل النشر عبر عمليات سيرفر مقيدة بس (مرحلة قصة، تعليق، إفراج باسم المفرج) — وكل كتابة بتتسجل في سجل الأمان. النشر نفسه ما بيتمش من هنا.'));
    var pwBox = el('div'); b.appendChild(pwBox);
    (async function () {
      var r = await api({ action: 'security_log', filter: 'pipeline_write' });
      pwBox.innerHTML = '';
      if (!r.ok) return errP(pwBox, r);
      var rows = (r.timeline || []).slice(0, 10);
      if (!rows.length) { pwBox.appendChild(el('p', null, 'مفيش كتابات خط إنتاج مسجلة لسه')); return; }
      rows.forEach(function (x) { pwBox.appendChild(el('p', null, '• ' + String(x.at || '').slice(0, 16).replace('T', ' ') + ' — ' + x.detail)); });
    })();

    // ---- Vulnerability scan ----
    secTitle(b, '🛡️ فحص الثغرات (OSV)');
    var vulnBox = el('div'); b.appendChild(vulnBox);
    async function loadVuln() {
      vulnBox.innerHTML = 'جاري التحميل…';
      var r = await api({ action: 'vuln_state' });
      vulnBox.innerHTML = '';
      if (!r.ok) return errP(vulnBox, r);
      var st = r.state || {};
      if (st.at) {
        var sev = st.severity || {};
        vulnBox.appendChild(el('p', null, 'آخر فحص: ' + String(st.at).slice(0, 16).replace('T', ' ') + ' — الإجمالي ' + (st.total || 0) + ' (حرجة ' + (sev.critical || 0) + '، عالية ' + (sev.high || 0) + '، متوسطة ' + (sev.medium || 0) + ')'));
        (st.vulns || []).slice(0, 10).forEach(function (v) { vulnBox.appendChild(el('p', null, '• ' + v.pkg + ' — ' + v.id)); });
      } else vulnBox.appendChild(el('p', null, 'مفيش فحص محفوظ لسه — الفحص المجدول بيشتغل يوميًا وبيبعت تنبيه غرفة عند ثغرة حرجة أو عالية جديدة.'));
      var scan = el('button', 'ta22btn primary', '🔍 افحص دلوقتي');
      scan.onclick = async function () {
        vulnBox.innerHTML = 'جاري الفحص…';
        var sr = await api({ action: 'vuln_scan_now' });
        if (!sr.ok) { vulnBox.innerHTML = ''; return errP(vulnBox, sr); }
        loadVuln();
      };
      vulnBox.appendChild(scan);
    }
    loadVuln();
  }

  function openGooglePanel() {
    var g = document.getElementById('ta22google');
    if (g) g.classList.add('open');
    if (window.__ta22 && window.__ta22.renderGoogle) window.__ta22.renderGoogle();
  }
  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta25drawerSec')) return;
    // Quick access pinned at the drawer top (Teva is mid-setup: Google link first).
    var quick = el('div'); quick.id = 'ta25quick';
    quick.appendChild(el('strong', null, '⭐ وصول سريع'));
    var qg = el('button', 'ta22btn primary', '🔗 ربط جوجل');
    qg.onclick = openGooglePanel;
    var qv = el('button', 'ta22btn', '🔐 الخزنة الآمنة');
    qv.onclick = function () { var v = document.getElementById('ta21vault'); if (v) v.classList.add('open'); if (window.__ta21openVault) window.__ta21openVault(); };
    var qp = el('button', 'ta22btn', '🔓 سجلات النشر والأذونات');
    qp.onclick = function () { P.wrap.classList.add('open'); render(); };
    quick.appendChild(qg); quick.appendChild(qv); quick.appendChild(qp);
    var h3 = drawer.querySelector('h3');
    if (h3 && h3.nextSibling) drawer.insertBefore(quick, h3.nextSibling); else drawer.insertBefore(quick, drawer.firstChild);
    var sec = el('div'); sec.id = 'ta25drawerSec';
    sec.appendChild(el('strong', null, '🔓 الأذونات المفتوحة'));
    var b1 = el('button', 'ta22btn', '🔓 سجلات النشر والأذونات');
    b1.onclick = function () { P.wrap.classList.add('open'); render(); };
    sec.appendChild(b1);
    drawer.appendChild(sec);
  }

  // ---- Google link inside the ⋮ settings screen (never depends on the drawer) ----
  async function deployApi(body) { var r = await fetch('/api/deploy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) }); return r.json(); }
  async function settingsGoogleFlow(box, btn, gmail) {
    btn.disabled = true; btn.textContent = 'بنجهّز رابط جوجل…';
    var a = await deployApi({ action: 'youtube_auth_url', gmail: !!gmail }).catch(function () { return null; });
    btn.disabled = false; btn.textContent = '🔗 ربط جوجل — موافقة جوجل';
    box.innerHTML = '';
    if (!a || !a.ok || !a.url) { box.appendChild(el('p', 'ta22bad', (a && a.error) || 'رابط الموافقة فشل — افتح «ربط جوجل» من الدرج')); return; }
    box.appendChild(el('p', null, 'بنودّيك لصفحة موافقة جوجل في نفس التبويب… لو ما اتحركتش، دوس الرابط ده:'));
    var lnk = el('a', null, '🔗 افتح موافقة جوجل'); lnk.href = a.url; lnk.style.cssText = 'display:block;font-weight:700;color:var(--accent,#ffc83c);padding:10px 0';
    box.appendChild(lnk);
    var cp = el('button', 'ta22btn', '📋 نسخ رابط الموافقة');
    cp.onclick = function () { try { navigator.clipboard.writeText(a.url); cp.textContent = '✓ اتنسخ — الصقه في المتصفح'; } catch (e) { cp.textContent = 'النسخ فشل — دوس الرابط فوق'; } };
    box.appendChild(cp);
    try { sessionStorage.setItem('ta_google_linking', '1'); } catch (e) {}
    setTimeout(function () { window.location.assign(a.url); }, 350);
  }
  function addSettingsGoogle() {
    var sp = document.getElementById('settingsPanel');
    if (!sp || document.getElementById('ta25setGoogle')) return;
    var inner = sp.querySelector('div');
    if (!inner) return;
    var sec = el('div'); sec.id = 'ta25setGoogle';
    sec.style.cssText = 'border:1px solid var(--line,#262640);border-radius:14px;padding:14px;margin:14px 0';
    sec.appendChild(el('h3', null, '🔗 ربط جوجل وGmail'));
    var st = el('p', null, 'بنفحص حالة الربط…');
    sec.appendChild(st);
    var gm = el('label', 'ta22row');
    var chk = el('input'); chk.type = 'checkbox'; chk.style.width = 'auto';
    gm.appendChild(chk); gm.appendChild(el('span', null, 'ضمّن Gmail (قراءة وإرسال) في نفس الموافقة'));
    sec.appendChild(gm);
    var go = el('button', 'ta22btn primary', '🔗 ربط جوجل — موافقة جوجل');
    var fb = el('div');
    go.onclick = function () { settingsGoogleFlow(fb, go, chk.checked); };
    sec.appendChild(go); sec.appendChild(fb);
    // Place next to the access/Gmail area: before the PIN/access section when found.
    var anchor = document.getElementById('saveAccess');
    var host = anchor;
    while (host && host.parentNode !== inner) host = host.parentNode;
    if (host) inner.insertBefore(sec, host); else inner.appendChild(sec);
    deployApi({ action: 'google_status' }).then(function (r) {
      if (r && r.ok && r.youtube) {
        st.textContent = 'مربوط ✅ — حساب جوجل مربوط ويوتيوب جاهز للرفع.' + (r.scopes ? ' الصلاحيات: ' + String(r.scopes).split(/\s+/).filter(Boolean).map(function (s) { return s.replace('https://www.googleapis.com/auth/', ''); }).join(' · ') : '');
        go.style.display = 'none'; gm.style.display = 'none';
      }
      else if (r && r.ok && !r.clientReady) st.textContent = 'الربط محتاج خطوة إعداد لمرة واحدة: YT_CLIENT_ID وYT_CLIENT_SECRET في متغيرات Vercel.';
      else st.textContent = 'لسه مش مربوط — دوس الزرار ووافق على صفحة جوجل نفسها (زيكو ما بيشوفش كلمة سرك).';
    }).catch(function () { st.textContent = 'فحص الربط فشل — جرّب الزرار على طول.'; });
  }
  function init() { addButtons(); addSettingsGoogle(); setTimeout(function () { addButtons(); addSettingsGoogle(); }, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta25 = { mark: 'ta-cicd-v1 ta-slack-v1 ta-pipewrite-v1 ta-vulnsched-v1 ta-drawerfix-v1 ta-setgoogle-v1 ta-quickaccess-v1' };
})();
