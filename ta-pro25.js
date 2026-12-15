// ta-cicd-v1 + ta-slack-v1 + ta-pipewrite-v1 + ta-vulnsched-v1 — opened
// permissions panel (Teva «افتحي», 2026-12-16): CI/CD deploy logs, Slack
// notifications, pipeline writes log, scheduled OSV scan state.
(function () {
  'use strict';
  function tok() { try { return localStorage.getItem('ta_token') || sessionStorage.getItem('ta_token') || ''; } catch (e) { return ''; } }
  async function api(body) { var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) }); return r.json(); }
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

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta25drawerSec')) return;
    var sec = el('div'); sec.id = 'ta25drawerSec';
    sec.appendChild(el('strong', null, '🔓 الأذونات المفتوحة'));
    var b1 = el('button', 'ta22btn', '🔓 سجلات النشر والأذونات');
    b1.onclick = function () { P.wrap.classList.add('open'); render(); };
    sec.appendChild(b1);
    drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta25 = { mark: 'ta-cicd-v1 ta-slack-v1 ta-pipewrite-v1 ta-vulnsched-v1' };
})();
