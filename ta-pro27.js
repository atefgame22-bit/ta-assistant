// ta-setup-v1 — «إكمال الإعداد» one-tap setup (Teva 2026-12-16 00:47 Cairo:
// handle setup end-to-end, minimize his steps). One owner tap runs server-side:
// VAPID generate+store, Telegram discover+test, GA4/GTM save+confirm, Google
// link status (consent stays Teva's tap on Google's page). No keys displayed.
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
  async function deployApi(body) { var r = await fetch('/api/deploy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) }); return r.json().catch(function () { return {}; }); }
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
  function urlB64ToUint8(s) {
    var pad = '='.repeat((4 - s.length % 4) % 4);
    var b64 = (s + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(b64); var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  var P = makePanel('ta27setup', '✅ إكمال الإعداد');
  var gaIn, gtmIn, statusBox, resultBox, pushBox, googleBox;

  function statusRow(label, ok, note) {
    var row = el('div', 'ta22row');
    var s = el('span', null, (ok ? '✅ ' : '⏳ ') + label + (note ? ' — ' + note : ''));
    s.style.flex = '1'; s.style.fontSize = '13.5px';
    row.appendChild(s);
    return row;
  }

  async function loadStatus() {
    statusBox.innerHTML = 'بنفحص حالة الإعداد…';
    var r = await api({ action: 'setup_status' });
    statusBox.innerHTML = '';
    if (!r.ok) return errP(statusBox, r);
    r.vapid = r.vapid || {}; r.telegram = r.telegram || {}; r.ga4 = r.ga4 || {}; r.google = r.google || {};
    statusBox.appendChild(statusRow('إشعارات الهاتف (VAPID)', r.vapid.configured, r.vapid.configured ? 'المفاتيح جاهزة على السيرفر' : 'هتتولد وتتحفظ تلقائيًا'));
    statusBox.appendChild(statusRow('تيليجرام', r.telegram.tokenSet && r.telegram.chatKnown, !r.telegram.tokenSet ? 'التوكن مش مضبوط' : r.telegram.chatKnown ? 'المحادثة معروفة' : 'هيتكتشف رقم المحادثة ويتبعت اختبار'));
    statusBox.appendChild(statusRow('تحليلات GA4/GTM', r.ga4.saved, r.ga4.saved ? 'محفوظة: ' + [r.ga4.ga4Id, r.ga4.gtmId].filter(Boolean).join(' · ') : 'الصق الرقم تحت'));
    statusBox.appendChild(statusRow('ربط جوجل', r.google.linked, r.google.linked ? 'مربوط' : 'محتاج موافقتك على صفحة جوجل'));
    // Prefill GA4/GTM: typed-but-unsaved (sessionStorage) wins over saved.
    var typedGa = '', typedGtm = '';
    try { typedGa = sessionStorage.getItem('ta27_ga4') || ''; typedGtm = sessionStorage.getItem('ta27_gtm') || ''; } catch (e) {}
    if (!gaIn.value) gaIn.value = typedGa || r.ga4.ga4Id || '';
    if (!gtmIn.value) gtmIn.value = typedGtm || r.ga4.gtmId || '';
    renderGoogle(r.google);
    renderPush(r.vapid.configured);
  }

  async function startGoogle(gmailChk, fb, btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'بنجهّز رابط جوجل…'; }
    var a = await deployApi({ action: 'youtube_auth_url', gmail: !!(gmailChk && gmailChk.checked) }).catch(function () { return null; });
    if (btn) { btn.disabled = false; btn.textContent = '🔗 اربط جوجل — موافقة جوجل'; }
    if (fb) {
      fb.innerHTML = '';
      if (!a || !a.ok || !a.url) { fb.appendChild(el('p', 'ta22bad', (a && a.error) || 'رابط الموافقة فشل — جرّب تاني')); return; }
      fb.appendChild(el('p', null, 'بنودّيك لصفحة موافقة جوجل في نفس التبويب… لو ما اتحركتش، دوس الرابط ده:'));
      var lnk = el('a', null, '🔗 افتح موافقة جوجل'); lnk.href = a.url; lnk.style.cssText = 'display:block;font-weight:700;color:var(--accent,#ffc83c);padding:10px 0';
      fb.appendChild(lnk);
      var cp = el('button', 'ta22btn', '📋 نسخ رابط الموافقة');
      cp.onclick = function () { try { navigator.clipboard.writeText(a.url); cp.textContent = '✓ اتنسخ — الصقه في المتصفح'; } catch (e) { cp.textContent = 'النسخ فشل — دوس الرابط فوق'; } };
      fb.appendChild(cp);
    } else if (!a || !a.ok || !a.url) { return; }
    try { sessionStorage.setItem('ta_google_linking', '1'); } catch (e) {}
    setTimeout(function () { window.location.assign(a.url); }, 350);
  }

  async function enablePush(fb, btn) {
    if (btn) btn.disabled = true;
    if (fb) fb.innerHTML = 'بنفعّل الإشعارات…';
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('المتصفح ده ما بيدعمش إشعارات الدفع');
      var perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error('إذن الإشعارات اترفض — فعّله من إعدادات المتصفح');
      var pk = await api({ action: 'vapid_public' });
      if (!pk.ok || !pk.publicKey) throw new Error('مفتاح الإشعارات مش جاهز — افتح التطبيق تاني وهيتجهز لوحده');
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8(pk.publicKey) });
      var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'push_subscribe', subscription: sub.toJSON() }) });
      var j = await r.json().catch(function () { return {}; });
      if (!j.ok) throw new Error(j.error || 'حفظ الاشتراك فشل');
      if (fb) { fb.innerHTML = ''; fb.appendChild(el('p', 'ta22ok', '✓ إشعارات الهاتف مفعّلة — إشعار عند نشر قصة جديدة.')); }
      return true;
    } catch (e) {
      if (fb) { fb.innerHTML = ''; fb.appendChild(el('p', 'ta22bad', String(e.message || e))); }
      return false;
    } finally { if (btn) btn.disabled = false; }
  }

  function renderGoogle(g) {
    googleBox.innerHTML = '';
    if (g && g.linked) {
      googleBox.appendChild(el('p', 'ta22ok', 'مربوط ✅ — حساب جوجل مربوط ويوتيوب جاهز.'));
      if (g.scopes) googleBox.appendChild(el('p', null, 'الصلاحيات: ' + String(g.scopes).split(/\s+/).filter(Boolean).map(function (s) { return s.replace('https://www.googleapis.com/auth/', ''); }).join(' · ')));
      if (g.linkedAt) googleBox.appendChild(el('p', null, 'وقت الربط: ' + new Date(g.linkedAt).toLocaleString('ar-EG')));
      return;
    }
    if (g && !g.clientReady) { googleBox.appendChild(el('p', 'ta22bad', 'ربط جوجل محتاج YT_CLIENT_ID وYT_CLIENT_SECRET في متغيرات Vercel الأول.')); return; }
    var gm = el('label', 'ta22row');
    var chk = el('input'); chk.type = 'checkbox'; chk.style.width = 'auto';
    gm.appendChild(chk); gm.appendChild(el('span', null, 'ضمّن Gmail (قراءة وإرسال) في نفس الموافقة'));
    googleBox.appendChild(gm);
    var go = el('button', 'ta22btn primary', '🔗 اربط جوجل — موافقة جوجل');
    var fb = el('div');
    go.onclick = function () { startGoogle(chk, fb, go); };
    googleBox.appendChild(go); googleBox.appendChild(fb);
  }

  function renderPush(vapidReady) {
    pushBox.innerHTML = '';
    if (!vapidReady) { pushBox.appendChild(el('p', null, 'بعد «إكمال الإعداد» هيظهر هنا زرار تفعيل إشعارات الهاتف.')); return; }
    var btn = el('button', 'ta22btn primary', '🔔 فعّل إشعارات الهاتف');
    var fb = el('div');
    btn.onclick = function () { enablePush(fb, btn); };
    pushBox.appendChild(btn); pushBox.appendChild(fb);
  }

  function render() {
    var b = P.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'الإعداد بيشتغل لوحده أول ما تفتح التطبيق: مفاتيح الإشعارات، اكتشاف تيليجرام واختباره، حفظ أرقام التحليلات. الزرار ده لإعادة التشغيل يدويًا عند الحاجة. ربط جوجل بيحتاج موافقتك على صفحة جوجل نفسها بس.'));
    secTitle(b, '📋 حالة الإعداد');
    statusBox = el('div'); b.appendChild(statusBox);
    secTitle(b, '📈 أرقام التحليلات (الصق مرة واحدة)');
    gaIn = el('input', 'ta22in'); gaIn.placeholder = 'G-XXXXXXXXXX'; gaIn.dir = 'ltr';
    gtmIn = el('input', 'ta22in'); gtmIn.placeholder = 'GTM-XXXXXXX (اختياري)'; gtmIn.dir = 'ltr';
    gaIn.oninput = function () { try { sessionStorage.setItem('ta27_ga4', gaIn.value); } catch (e) {} };
    gtmIn.oninput = function () { try { sessionStorage.setItem('ta27_gtm', gtmIn.value); } catch (e) {} };
    b.appendChild(gaIn); b.appendChild(gtmIn);
    var run = el('button', 'ta22btn primary', '✅ إكمال الإعداد دلوقتي');
    run.style.cssText = 'width:100%;padding:14px;font-size:16px;margin-top:10px';
    resultBox = el('div');
    run.onclick = async function () {
      run.disabled = true; run.textContent = 'جاري إكمال الإعداد…';
      resultBox.innerHTML = '';
      var r = await api({ action: 'setup_run', ga4Id: gaIn.value, gtmId: gtmIn.value });
      run.disabled = false; run.textContent = '✅ إكمال الإعداد دلوقتي';
      if (!r.ok) return errP(resultBox, r);
      var names = { vapid: 'إشعارات الهاتف', telegram: 'تيليجرام', ga4: 'تحليلات GA4/GTM', google: 'ربط جوجل' };
      (r.steps || []).forEach(function (st) {
        resultBox.appendChild(el('p', st.ok ? 'ta22ok' : 'ta22bad', (st.ok ? '✅ ' : '❌ ') + (names[st.id] || st.id) + ': ' + st.note));
      });
      if (r.summary) resultBox.appendChild(el('p', null, 'خلص ' + r.summary.done + ' من ' + r.summary.total + ' خطوات.'));
      loadStatus();
    };
    b.appendChild(run); b.appendChild(resultBox);
    secTitle(b, '🔔 إشعارات الهاتف');
    pushBox = el('div'); b.appendChild(pushBox);
    secTitle(b, '🔗 ربط جوجل');
    googleBox = el('div'); b.appendChild(googleBox);
    loadStatus();
  }

  function open() { P.wrap.classList.add('open'); render(); }

  // ---- auto-run on owner load (Teva 2026-12-16 00:54: no taps beyond opening) ----
  var _autoStarted = false;
  function pushGranted() { try { return ('Notification' in window) && Notification.permission === 'granted'; } catch (e) { return false; } }
  function showAutoLine(r) {
    var chat = document.getElementById('chat');
    if (!chat || document.getElementById('ta27autoLine')) return;
    var taps = [];
    (r.steps || []).forEach(function (s) { if (s.needsTap && !s.ok) taps.push(s.id); });
    var vapidOk = (r.steps || []).some(function (s) { return s.id === 'vapid' && s.ok; });
    if (vapidOk && !pushGranted()) taps.push('push');
    var line = r.line || ('الإعداد اكتمل: ' + ((r.summary && r.summary.done) || 0) + ' من ' + ((r.summary && r.summary.total) || 4));
    var d = el('div', 'msg bot'); d.id = 'ta27autoLine';
    d.appendChild(el('div', null, '✅ ' + line));
    var fb = el('div');
    if (taps.indexOf('google') >= 0 && r.google && r.google.clientReady) {
      var gb = el('button', 'act', '🔗 موافقة جوجل');
      gb.onclick = function () { startGoogle(null, fb, gb); };
      d.appendChild(gb);
    }
    if (taps.indexOf('push') >= 0) {
      var pb = el('button', 'act', '🔔 إذن إشعارات الهاتف');
      pb.onclick = async function () { var ok = await enablePush(fb, pb); if (ok) pb.remove(); };
      d.appendChild(pb);
    }
    if (taps.indexOf('ga4') >= 0) {
      var ab = el('button', 'act', '📈 الصق رقم GA4');
      ab.onclick = open;
      d.appendChild(ab);
    }
    d.appendChild(fb);
    chat.appendChild(d);
    chat.scrollTop = chat.scrollHeight;
  }
  async function autoSetup() {
    if (_autoStarted) return;
    if (!tok()) return;
    _autoStarted = true;
    var ga = '', gtm = '';
    try { ga = sessionStorage.getItem('ta27_ga4') || ''; gtm = sessionStorage.getItem('ta27_gtm') || ''; } catch (e) {}
    var r = await api({ action: 'setup_auto', ga4Id: ga, gtmId: gtm, pushGranted: pushGranted() }).catch(function () { return null; });
    if (!r || !r.ok) return; // non-owner or transient — stay silent
    var shown = false;
    try { shown = sessionStorage.getItem('ta27_auto_shown') === '1'; } catch (e) {}
    if (r.ran || !shown) {
      showAutoLine(r);
      try { sessionStorage.setItem('ta27_auto_shown', '1'); } catch (e) {}
    }
  }
  function autoSetupWait() {
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (tok()) { clearInterval(iv); autoSetup(); }
      else if (tries > 20) clearInterval(iv);
    }, 1500);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (drawer && !document.getElementById('ta27quickBtn')) {
      var btn = el('button', 'ta22btn primary', '✅ إكمال الإعداد');
      btn.id = 'ta27quickBtn';
      btn.onclick = open;
      var quick = document.getElementById('ta25quick');
      if (quick) quick.insertBefore(btn, quick.children[1] || null);
      else {
        var sec = el('div'); sec.id = 'ta27drawerSec';
        sec.appendChild(el('strong', null, '✅ الإعداد'));
        sec.appendChild(btn);
        drawer.appendChild(sec);
      }
    }
    var sp = document.getElementById('settingsPanel');
    if (sp && !document.getElementById('ta27setSetup')) {
      var inner = sp.querySelector('div');
      if (inner) {
        var sec2 = el('div'); sec2.id = 'ta27setSetup';
        sec2.style.cssText = 'border:1px solid var(--line,#262640);border-radius:14px;padding:14px;margin:14px 0';
        sec2.appendChild(el('h3', null, '✅ إكمال الإعداد'));
        sec2.appendChild(el('p', null, 'ضغطة واحدة بتكمل الإعداد على السيرفر: الإشعارات، تيليجرام، التحليلات، وحالة ربط جوجل.'));
        var ob = el('button', 'ta22btn primary', '✅ افتح إكمال الإعداد');
        ob.onclick = open;
        sec2.appendChild(ob);
        var anchor = document.getElementById('ta25setGoogle');
        if (anchor && anchor.parentNode === inner) inner.insertBefore(sec2, anchor);
        else inner.appendChild(sec2);
      }
    }
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); setTimeout(addButtons, 4000); autoSetupWait(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta27 = { mark: 'ta-setup-auto-v1', open: open, auto: autoSetup };
})();
