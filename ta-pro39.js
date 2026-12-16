// ta-pro39-v1 — Ziko gated Cloudflare Pages publish panel (Teva 2026-12-16
// 03:29 «ادّي زيكو صلاحية النشر»). Deploys a prepared site bundle ONLY
// when the server finds BOTH Hub records for that exact bundle: Amelia's
// RATING9+ measurement and Teva's «انشر» word. The panel only asks the
// server; gates are computed server-side and cannot be set from here.
(function () {
  'use strict';
  var L = {};
  L.gateSummary = function (gate) {
    if (!gate) return 'مفيش نتيجة بوابة';
    if (gate.ready) return '✅ البوابات كاملة — جاهز للنشر (بصمة ' + gate.bundleMd5 + ')';
    return '⛔ النشر واقف: ' + (gate.reasons || []).join('؛ ');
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

  var p = panel('ta39cf', '🚀 نشر الموقع — Cloudflare (مبوّب)');
  p.body.appendChild(el('p', null, 'النشر بيحصل بس لو السيرفر لقى في الغرفة: قياس أميليا «RATING9+» + بصمة الحزمة، وكلمة تيفا «انشر» للحزمة نفسها. التوكن بيتحط على السيرفر (CF_PAGES_TOKEN) — صفر مفاتيح هنا.'));
  var nameI = el('input'); nameI.placeholder = 'اسم الحزمة (زي ما اتحفظت في حزم المواقع)'; nameI.style.cssText = 'width:100%;margin:6px 0';
  p.body.appendChild(nameI);
  var out = el('div'); out.style.cssText = 'font-size:14px;line-height:1.8;white-space:pre-wrap;margin-top:8px';
  var gateBtn = el('button', 'ta22btn', '🔍 افحص البوابات');
  gateBtn.onclick = async function () {
    out.textContent = 'بفحص البوابات في الغرفة…';
    var r = await api({ action: 'cf_gate', name: nameI.value.trim() });
    out.textContent = r && r.ok ? L.gateSummary(r.gate) + '\n' + r.text : '⚠️ ' + ((r && r.error) || 'فشل');
  };
  var depBtn = el('button', 'ta22btn', '🚀 انشر الحزمة');
  depBtn.onclick = async function () {
    out.textContent = 'بنشر… البوابات بتتفحص على السيرفر الأول';
    var r = await api({ action: 'cf_deploy', name: nameI.value.trim(), toHub: true });
    if (r && r.ok && r.deployed) out.textContent = '✅ اتنشر وقست الحي:\n' + r.proof;
    else if (r && r.ok) out.textContent = L.gateSummary(r.gate) + '\nصفر رفع حصل.';
    else out.textContent = '⚠️ ' + ((r && r.error) || 'فشل');
  };
  p.body.appendChild(gateBtn); p.body.appendChild(depBtn); p.body.appendChild(out);

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta39drawerSec')) return;
    var sec = el('div'); sec.id = 'ta39drawerSec';
    sec.appendChild(el('strong', null, '🌐 نشر الموقع'));
    var b = el('button', 'ta22btn', '🚀 نشر Cloudflare المبوّب');
    b.onclick = function () { p.wrap.classList.add('open'); };
    sec.appendChild(b);
    drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta39 = L;
})();
