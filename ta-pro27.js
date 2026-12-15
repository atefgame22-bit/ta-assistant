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

  function renderGoogle(g) {
    googleBox.innerHTML = '';
    if (g && g.linked) { googleBox.appendChild(el('p', 'ta22ok', '✓ حساب جوجل مربوط — يوتيوب جاهز.')); return; }
    if (g && !g.clientReady) { googleBox.appendChild(el('p', 'ta22bad', 'ربط جوجل محتاج YT_CLIENT_ID وYT_CLIENT_SECRET في متغيرات Vercel الأول.')); return; }
    var gm = el('label', 'ta22row');
    var chk = el('input'); chk.type = 'checkbox'; chk.style.width = 'auto';
    gm.appendChild(chk); gm.appendChild(el('span', null, 'ضمّن Gmail (قراءة وإرسال) في نفس الموافقة'));
    googleBox.appendChild(gm);
    var go = el('button', 'ta22btn primary', '🔗 اربط جوجل — موافقة جوجل');
    var fb = el('div');
    go.onclick = async function () {
      go.disabled = true; go.textContent = 'بنجهّز رابط جوجل…';
      var a = await deployApi({ action: 'youtube_auth_url', gmail: !!chk.checked }).catch(function () { return null; });
      go.disabled = false; go.textContent = '🔗 اربط جوجل — موافقة جوجل';
      fb.innerHTML = '';
      if (!a || !a.ok || !a.url) { fb.appendChild(el('p', 'ta22bad', (a && a.error) || 'رابط الموافقة فشل — جرّب تاني')); return; }
      fb.appendChild(el('p', null, 'بنودّيك لصفحة موافقة جوجل في نفس التبويب… لو ما اتحركتش، دوس الرابط ده:'));
      var lnk = el('a', null, '🔗 افتح موافقة جوجل'); lnk.href = a.url; lnk.style.cssText = 'display:block;font-weight:700;color:var(--accent,#ffc83c);padding:10px 0';
      fb.appendChild(lnk);
      var cp = el('button', 'ta22btn', '📋 نسخ رابط الموافقة');
      cp.onclick = function () { try { navigator.clipboard.writeText(a.url); cp.textContent = '✓ اتنسخ — الصقه في المتصفح'; } catch (e) { cp.textContent = 'النسخ فشل — دوس الرابط فوق'; } };
      fb.appendChild(cp);
      try { sessionStorage.setItem('ta_google_linking', '1'); } catch (e) {}
      setTimeout(function () { window.location.assign(a.url); }, 350);
    };
    googleBox.appendChild(go); googleBox.appendChild(fb);
  }

  function renderPush(vapidReady) {
    pushBox.innerHTML = '';
    if (!vapidReady) { pushBox.appendChild(el('p', null, 'بعد «إكمال الإعداد» هيظهر هنا زرار تفعيل إشعارات الهاتف.')); return; }
    var btn = el('button', 'ta22btn primary', '🔔 فعّل إشعارات الهاتف');
    var fb = el('div');
    btn.onclick = async function () {
      btn.disabled = true; fb.innerHTML = 'بنفعّل الإشعارات…';
      try {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('المتصفح ده ما بيدعمش إشعارات الدفع');
        var perm = await Notification.requestPermission();
        if (perm !== 'granted') throw new Error('إذن الإشعارات اترفض — فعّله من إعدادات المتصفح');
        var pk = await api({ action: 'vapid_public' });
        if (!pk.ok || !pk.publicKey) throw new Error('مفتاح الإشعارات مش جاهز — دوس «إكمال الإعداد» الأول');
        var reg = await navigator.serviceWorker.ready;
        var sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8(pk.publicKey) });
        var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'push_subscribe', subscription: sub.toJSON() }) });
        var j = await r.json().catch(function () { return {}; });
        if (!j.ok) throw new Error(j.error || 'حفظ الاشتراك فشل');
        fb.innerHTML = ''; fb.appendChild(el('p', 'ta22ok', '✓ إشعارات الهاتف مفعّلة — إشعار عند نشر قصة جديدة.'));
      } catch (e) {
        fb.innerHTML = ''; fb.appendChild(el('p', 'ta22bad', String(e.message || e)));
      }
      btn.disabled = false;
    };
    pushBox.appendChild(btn); pushBox.appendChild(fb);
  }

  function render() {
    var b = P.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'ضغطة واحدة بتكمل الإعداد على السيرفر: مفاتيح الإشعارات، اكتشاف تيليجرام واختباره، حفظ أرقام التحليلات. ربط جوجل بيحتاج موافقتك على صفحة جوجل نفسها بس.'));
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
  function init() { addButtons(); setTimeout(addButtons, 1500); setTimeout(addButtons, 4000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta27 = { mark: 'ta-setup-v1', open: open };
})();
