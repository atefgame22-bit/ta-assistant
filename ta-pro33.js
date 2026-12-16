// ta-pro33-v1 — Ziko maximum capability (Teva 2026-12-16 02:21): publish-slot
// editor + full packages, A/B metadata testing (zero delete/republish),
// tool-parity roadmap, story-line reviewer, packaging variants, competitor
// digest, self-ship with auto-rollback, site-bundle builder. Hard gates stay:
// Amelia 9+ on the in-room file, Teva «نشر مؤكد», spending, keys/identity.
(function () {
  'use strict';
  var L = {};
  L.slotFormValid = function (f) {
    f = f || {};
    var miss = [];
    if (!String(f.title || '').trim()) miss.push('العنوان');
    if (!String(f.videoName || '').trim()) miss.push('اسم الملف');
    if (!String(f.at || '').trim()) miss.push('الموعد');
    if (!(f.platforms || []).length) miss.push('منصة واحدة على الأقل');
    if (!String(f.description || '').trim()) miss.push('الوصف');
    if (!/ذكاء\s*(?:ال)?اصطناعي|AI/i.test(String(f.description || ''))) miss.push('إفصاح الذكاء الاصطناعي في الوصف');
    if (!String(f.pinnedQuestion || '').trim()) miss.push('سؤال التعليق المثبّت');
    return { ok: miss.length === 0, missing: miss };
  };
  L.metaFormValid = function (f) {
    f = f || {};
    var miss = [];
    if (!String(f.video || '').trim()) miss.push('الفيديو');
    ['a', 'b'].forEach(function (k) {
      var v = f[k] || {};
      if (!String(v.title || '').trim()) miss.push('عنوان النسخة ' + k.toUpperCase());
      if (!String(v.description || '').trim()) miss.push('وصف النسخة ' + k.toUpperCase());
      if (!String(v.pinnedQuestion || '').trim()) miss.push('سؤال النسخة ' + k.toUpperCase());
    });
    return { ok: miss.length === 0, missing: miss };
  };
  L.gateLine = function (g) {
    if (!g) return 'البوابات: لسه ما اتفحصتش';
    return g.ready ? '✅ جاهز للنشر (أميليا ' + g.score + '/10 + كلمة تيفا)' : '⛔ ' + (g.reasons || []).join('؛ ');
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt) { if (navigator.clipboard) navigator.clipboard.writeText(txt); }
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
  function field(parent, label, ph, area) {
    var w = el('div'); w.style.cssText = 'margin:6px 0';
    w.appendChild(el('label', null, label));
    var i = area ? el('textarea') : el('input');
    i.placeholder = ph || ''; i.style.cssText = 'width:100%' + (area ? ';min-height:56px' : '');
    w.appendChild(i); parent.appendChild(w); return i;
  }
  function outBox(parent) { var o = el('div'); o.style.cssText = 'font-size:14px;line-height:1.8;white-space:pre-wrap;margin-top:8px'; parent.appendChild(o); return o; }
  function err(o, r) { o.textContent = '⚠️ ' + ((r && r.error) || 'فشل — جرّب تاني'); }

  // ---------- 1) publish slots ----------
  var sp = panel('ta33slots', '🗓️ خانات النشر وحزمها — زيكو');
  var sList = outBox(sp.body);
  var sTitle = field(sp.body, 'عنوان الفيديو', 'عنوان يفتح فضول');
  var sVideo = field(sp.body, 'اسم ملف الفيديو في الغرفة', 'shortB_final.mp4'); sVideo.dir = 'ltr';
  var sAt = field(sp.body, 'الموعد', ''); sAt.type = 'datetime-local';
  var sPlats = el('div'); sPlats.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;margin:6px 0';
  var sChecks = {};
  ['youtube', 'tiktok', 'facebook', 'instagram'].forEach(function (p) {
    var lab = el('label', null, p + ' '); var cb = el('input'); cb.type = 'checkbox'; cb.style.cssText = 'width:18px;height:18px';
    lab.appendChild(cb); sPlats.appendChild(lab); sChecks[p] = cb;
  });
  sp.body.appendChild(sPlats);
  var sDesc = field(sp.body, 'الوصف (مع إفصاح الذكاء الاصطناعي)', 'وصف ينتهي بسؤال…', true);
  var sPin = field(sp.body, 'سؤال التعليق المثبّت', 'لو كنت مكانه: تعمل كده ولا كده؟');
  var sOut = outBox(sp.body);
  var sEditId = null;
  async function renderSlots() {
    sList.textContent = 'بنحمّل…';
    var r = await api({ action: 'slot_get' });
    if (!r || !r.ok) return err(sList, r);
    sList.innerHTML = '';
    (r.slots || []).forEach(function (sl) {
      var c = el('div', 'ta22item');
      c.appendChild(el('div', null, sl.title + ' — ' + (sl.platforms || []).join('، ') + ' — ' + sl.at + ' [' + sl.status + ']'));
      c.appendChild(el('p', null, L.gateLine(sl.gate)));
      var row = el('div', 'ta22row');
      var ed = el('button', 'ta22btn', '✏️ عدّل/انقل'); ed.onclick = function () {
        sEditId = sl.id; sTitle.value = sl.title; sVideo.value = sl.videoName; sAt.value = sl.at; sDesc.value = sl.description; sPin.value = sl.pinnedQuestion;
        Object.keys(sChecks).forEach(function (p) { sChecks[p].checked = (sl.platforms || []).indexOf(p) >= 0; });
        sOut.textContent = 'بتعدّل خانة: ' + sl.title + ' — غيّر الموعد أو أي حقل ودوس «احفظ».';
      };
      var pk = el('button', 'ta22btn', '📦 الحزمة'); pk.onclick = async function () { var rr = await api({ action: 'slot_package', id: sl.id }); sOut.textContent = rr && rr.ok ? rr.text : ('⚠️ ' + (rr.error || 'فشل')); };
      var pkH = el('button', 'ta22btn', '📦 للغرفة'); pkH.onclick = async function () { var rr = await api({ action: 'slot_package', id: sl.id, toHub: true }); sOut.textContent = rr && rr.ok ? 'اتبعتت الحزمة للغرفة ✓' : ('⚠️ ' + (rr.error || 'فشل')); };
      var hold = el('button', 'ta22btn', sl.status === 'hold' ? '▶️ إفراج' : '⏸️ وقف');
      hold.onclick = async function () {
        var rr = sl.status === 'hold' ? await api({ action: 'slot_put', releaseId: sl.id, releasedBy: 'زيكو (بطلب من الواجهة)' }) : await api({ action: 'slot_put', holdId: sl.id });
        if (rr && rr.ok) renderSlots(); else err(sOut, rr);
      };
      var del = el('button', 'ta22btn danger', '🗑️'); del.onclick = async function () { var rr = await api({ action: 'slot_put', deleteId: sl.id }); if (rr && rr.ok) renderSlots(); };
      row.appendChild(ed); row.appendChild(pk); row.appendChild(pkH); row.appendChild(hold); row.appendChild(del);
      c.appendChild(row); sList.appendChild(c);
    });
    if (!(r.slots || []).length) sList.textContent = 'مفيش خانات نشر لسه — اعمل أول خانة تحت.';
  }
  var sSave = el('button', 'ta22btn primary', '💾 احفظ الخانة'); sSave.style.cssText = 'width:100%;margin-top:8px';
  sSave.onclick = async function () {
    var item = { id: sEditId || undefined, title: sTitle.value, videoName: sVideo.value, at: sAt.value, platforms: Object.keys(sChecks).filter(function (p) { return sChecks[p].checked; }), description: sDesc.value, pinnedQuestion: sPin.value };
    var v = L.slotFormValid(item);
    if (!v.ok) { sOut.textContent = '⚠️ ناقص: ' + v.missing.join('، '); return; }
    var rr = await api({ action: 'slot_put', item: item });
    if (rr && rr.ok) { sEditId = null; sOut.textContent = 'اتحفظت الخانة ✓ — النشر بعد بوابة أميليا 9+ وكلمة تيفا.'; renderSlots(); } else err(sOut, rr);
  };
  sp.body.appendChild(sSave);
  var sNote = el('p', null, 'الجدولة تجهيز كامل (ملف + تغليف + إفصاح + سؤال). النشر الفعلي بعد تقييم أميليا 9+ على الملف في الغرفة وكلمة تيفا «نشر مؤكد» — البوابات بتتفحص تلقائيًا من الغرفة.');
  sp.body.appendChild(sNote);

  // ---------- 2) meta A/B ----------
  var mp = panel('ta33meta', '🧪 A/B بيانات وصفية — زيكو');
  mp.body.appendChild(el('p', null, 'اختبار عنوان/وصف/سؤال على المنشور الحي نفسه — صفر حذف وإعادة نشر. التبديل باعتماد أميليا في الغرفة وتنفيذ تياغو اليدوي مع إثبات.'));
  var mList = outBox(mp.body);
  var mVideo = field(mp.body, 'الفيديو (اسم/رابط)', 'Short A — d8JDrSf8n78');
  function variant(parent, label) {
    parent.appendChild(el('strong', null, label));
    return {
      title: field(parent, 'العنوان', ''),
      desc: field(parent, 'الوصف', '', true),
      pin: field(parent, 'سؤال التعليق', ''),
      imp: field(parent, 'مرات الظهور', '0'),
      ctr: field(parent, 'CTR %', '0'),
      views: field(parent, 'المشاهدات', '0'),
      get: function () { return { title: this.title.value, description: this.desc.value, pinnedQuestion: this.pin.value, impressions: +this.imp.value || 0, ctr: +this.ctr.value || 0, views: +this.views.value || 0 }; }
    };
  }
  var mA = variant(mp.body, 'النسخة A'), mB = variant(mp.body, 'النسخة B');
  var mOut = outBox(mp.body);
  async function renderMeta() {
    mList.textContent = 'بنحمّل…';
    var r = await api({ action: 'meta_ab_get' });
    if (!r || !r.ok) return err(mList, r);
    mList.innerHTML = '';
    (Array.isArray(r.tests) ? r.tests : []).forEach(function (t) {
      var c = el('div', 'ta22item');
      c.appendChild(el('div', null, t.video + ' [' + t.platform + '] — تبديل: ' + t.swap.status));
      c.appendChild(el('p', null, 'A: ' + t.a.title + ' | CTR ' + t.a.ctr + '% | ظهور ' + t.a.impressions));
      c.appendChild(el('p', null, 'B: ' + t.b.title + ' | CTR ' + t.b.ctr + '% | ظهور ' + t.b.impressions));
      c.appendChild(el('p', 'ta22ok', t.winnerNote));
      var row = el('div', 'ta22row');
      var ap = el('button', 'ta22btn', '✅ اعتماد التبديل'); ap.onclick = async function () { var rr = await api({ action: 'meta_ab_put', swapId: t.id, nextStatus: 'approved' }); if (rr && rr.ok) renderMeta(); else err(mOut, rr); };
      var ord = el('button', 'ta22btn', '🔁 أمر تياغو'); ord.onclick = async function () { var rr = await api({ action: 'meta_ab_order', id: t.id }); mOut.textContent = rr && rr.ok ? rr.text : ('⚠️ ' + (rr.error || 'فشل')); };
      var ordH = el('button', 'ta22btn', '🔁 للغرفة'); ordH.onclick = async function () { var rr = await api({ action: 'meta_ab_order', id: t.id, toHub: true }); mOut.textContent = rr && rr.ok ? 'اتبعت الأمر للغرفة ✓' : ('⚠️ ' + (rr.error || 'فشل')); };
      var ap2 = el('button', 'ta22btn', '✔️ اتطبق (إثبات)'); ap2.onclick = async function () { var proof = prompt('إثبات التطبيق (رابط/وصف لقطة تياغو):'); if (!proof) return; var rr = await api({ action: 'meta_ab_put', swapId: t.id, nextStatus: 'applied', proof: proof }); if (rr && rr.ok) renderMeta(); else err(mOut, rr); };
      row.appendChild(ap); row.appendChild(ord); row.appendChild(ordH); row.appendChild(ap2);
      c.appendChild(row); mList.appendChild(c);
    });
    if (!Array.isArray(r.tests) || !r.tests.length) mList.textContent = 'مفيش اختبارات A/B لسه.';
  }
  var mSave = el('button', 'ta22btn primary', '💾 احفظ الاختبار'); mSave.style.cssText = 'width:100%;margin-top:8px';
  mSave.onclick = async function () {
    var test = { video: mVideo.value, a: mA.get(), b: mB.get() };
    var v = L.metaFormValid(test);
    if (!v.ok) { mOut.textContent = '⚠️ ناقص: ' + v.missing.join('، '); return; }
    var rr = await api({ action: 'meta_ab_put', test: test });
    if (rr && rr.ok) { mOut.textContent = 'اتحفظ الاختبار ✓ — الحكم بيظهر بعد 100+ ظهور لكل نسخة.'; renderMeta(); } else err(mOut, rr);
  };
  mp.body.appendChild(mSave);

  // ---------- 3) parity + quick tools ----------
  var pp = panel('ta33parity', '🧭 تكافؤ أدوات زيكو');
  var pOut = outBox(pp.body);
  var pLoad = el('button', 'ta22btn primary', '🧭 اعرض خريطة التكافؤ'); pLoad.style.cssText = 'width:100%';
  pLoad.onclick = async function () { var r = await api({ action: 'parity_get' }); pOut.textContent = r && r.ok ? r.text : ('⚠️ ' + (r.error || 'فشل')); };
  pp.body.appendChild(pLoad);
  var pCopy = el('button', 'ta22btn', '📋 انسخ الخريطة'); pCopy.onclick = function () { copy(pOut.textContent); };
  pp.body.appendChild(pCopy);
  pp.body.appendChild(el('h4', null, '📝 مراجع سطور القصص'));
  var lName = field(pp.body, 'اسم القصة', 'قصة 15');
  var lLines = field(pp.body, 'السطور (سطر لكل جملة)', 'السطر الأول…', true);
  var lOut = outBox(pp.body);
  var lGo = el('button', 'ta22btn primary', '📝 راجع السطور');
  lGo.onclick = async function () { var r = await api({ action: 'line_review', lines: lLines.value, name: lName.value }); lOut.textContent = r && r.ok ? r.text : ('⚠️ ' + (r.error || 'فشل')); };
  var lHub = el('button', 'ta22btn', '📝 للغرفة');
  lHub.onclick = async function () { var r = await api({ action: 'line_review', lines: lLines.value, name: lName.value, toHub: true }); lOut.textContent = r && r.ok ? r.text + '\n(اتبعتت للغرفة ✓)' : ('⚠️ ' + (r.error || 'فشل')); };
  pp.body.appendChild(lGo); pp.body.appendChild(lHub);
  pp.body.appendChild(el('h4', null, '✨ نسخ تغليف جاهزة'));
  var gHero = field(pp.body, 'البطل', 'سامي');
  var gInc = field(pp.body, 'الحادثة', 'راح يبيع كشكوله بخمسة جنيه');
  var gTwist = field(pp.body, 'التحول', 'عم رزق ادّاله حاجة أغلى من الفلوس');
  var gOut = outBox(pp.body);
  var gGo = el('button', 'ta22btn primary', '✨ ولّد النسخ');
  gGo.onclick = async function () {
    var r = await api({ action: 'packaging_variants', hero: gHero.value, incident: gInc.value, twist: gTwist.value });
    if (!r || !r.ok) return err(gOut, r);
    var v = r.variants || {}; v.titles = Array.isArray(v.titles) ? v.titles : [];
    gOut.textContent = v.titles.map(function (t, i) { return (i + 1) + ') [' + t.score + '/10] ' + t.title + '\n   ' + t.notes.join('؛ '); }).join('\n') +
      '\n\nالوصف:\n' + v.description + '\n\nالسؤال المثبّت: ' + v.pinnedQuestion + '\nنص المصغرة: ' + v.thumbText;
  };
  pp.body.appendChild(gGo);
  pp.body.appendChild(el('h4', null, '🔭 ملخص أنماط المنافسين'));
  var cOut = outBox(pp.body);
  var cGo = el('button', 'ta22btn primary', '🔭 اعرض الملخص');
  cGo.onclick = async function () { var r = await api({ action: 'competitor_digest' }); cOut.textContent = r && r.ok ? r.text : ('⚠️ ' + (r.error || 'فشل')); };
  var cHub = el('button', 'ta22btn', '🔭 للغرفة');
  cHub.onclick = async function () { var r = await api({ action: 'competitor_digest', toHub: true }); cOut.textContent = r && r.ok ? r.text + '\n(اتبعت للغرفة ✓)' : ('⚠️ ' + (r.error || 'فشل')); };
  pp.body.appendChild(cGo); pp.body.appendChild(cHub);

  // ---------- 4) self-ship ----------
  var hp = panel('ta33ship', '🚀 شحن ذاتي للكود — زيكو');
  hp.body.appendChild(el('p', null, 'زيكو يشحن تحسينات كود لملفات ta-proNN.js بس، بفحوص صياغة وأنماط محظورة قبل النشر، وفحص صحة بعد النشر: لو الحي ما طابقش خلال 10 دقائق بيحصل تراجع تلقائي. كل شحنة مسجلة قبل/بعد وتتبلغ في الغرفة.'));
  var hFile = field(hp.body, 'الملف (ta-proNN.js)', 'ta-pro33.js'); hFile.dir = 'ltr';
  var hNote = field(hp.body, 'ملاحظة التحسين', 'إيه اتحسن وليه');
  var hCode = field(hp.body, 'الكود الجديد كاملًا', '// ta-pro33-v2 …', true); hCode.dir = 'ltr'; hCode.style.minHeight = '120px';
  var hOut = outBox(hp.body);
  var hGo = el('button', 'ta22btn primary', '🚀 اشحن التحسين'); hGo.style.cssText = 'width:100%';
  hGo.onclick = async function () { var r = await api({ action: 'selfship', file: hFile.value.trim(), content: hCode.value, note: hNote.value }); hOut.textContent = r && r.ok ? ('اتشحنت ✓ بصمة ' + String(r.md5 || '').slice(0, 8) + ' — فحص الصحة شغال، والتراجع تلقائي لو فشل.') : ('⚠️ ' + (r.error || 'فشل')); renderShip(); };
  hp.body.appendChild(hGo);
  var hHealth = el('button', 'ta22btn', '🩺 افحص الصحة دلوقتي');
  hHealth.onclick = async function () { var r = await api({ action: 'selfship_health' }); hOut.textContent = r ? ('الحالة: ' + (r.status || r.error || '؟') + (r.why ? ' — ' + r.why : '')) : 'فشل'; renderShip(); };
  hp.body.appendChild(hHealth);
  var hLog = outBox(hp.body);
  async function renderShip() {
    var r = await api({ action: 'selfship_status' });
    if (!r || !r.ok) return;
    hLog.textContent = (r.pending ? '⏳ شحنة معلقة: ' + r.pending.file + ' — ' + (r.pending.note || '') + '\n' : 'مفيش شحنات معلقة.\n') +
      (Array.isArray(r.log) ? r.log : []).map(function (x) { return '• ' + String(x.at || '').slice(0, 16).replace('T', ' ') + ' — ' + x.file + ' — ' + x.result + (x.note ? ' — ' + x.note : ''); }).join('\n');
  }

  // ---------- 5) site bundle ----------
  var bp = panel('ta33bundle', '🌐 حزم مواقع — زيكو');
  bp.body.appendChild(el('p', null, 'حزمة بصيغة GA4: ملفات + مانيفست MD5 + قائمة إثبات رندر. الصفحات المحمية محتاجة اعتماد أميليا المقاس في الغرفة («اعتماد حزمة» + اسم الحزمة). النشر عند أميليا بعد كلمة تيفا.'));
  var bName = field(bp.body, 'اسم الحزمة', 'platform_v4_3_20261216'); bName.dir = 'ltr';
  var bFiles = field(bp.body, 'الملفات (JSON: [{"name":"x.html","content":"…"}])', '[{"name":"page.html","content":"<html>…"}]', true); bFiles.dir = 'ltr'; bFiles.style.minHeight = '100px';
  var bOut = outBox(bp.body);
  var bGo = el('button', 'ta22btn primary', '🌐 ابني الحزمة'); bGo.style.cssText = 'width:100%';
  bGo.onclick = async function () {
    var files; try { files = JSON.parse(bFiles.value || '[]'); } catch (e) { bOut.textContent = '⚠️ JSON الملفات غير صالح'; return; }
    var r = await api({ action: 'site_bundle', name: bName.value, files: files, toHub: true });
    bOut.textContent = r && r.ok ? r.text + '\n\nاتحفظت: ' + r.file : ('⚠️ ' + (r.error || 'فشل'));
  };
  bp.body.appendChild(bGo);

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta33drawerSec')) return;
    var sec = el('div'); sec.id = 'ta33drawerSec';
    sec.appendChild(el('strong', null, '🚀 قدرات قصوى — زيكو'));
    [['🗓️ خانات النشر', function () { sp.wrap.classList.add('open'); renderSlots(); }],
     ['🧪 A/B بيانات وصفية', function () { mp.wrap.classList.add('open'); renderMeta(); }],
     ['🧭 تكافؤ وأدوات', function () { pp.wrap.classList.add('open'); }],
     ['🚀 شحن ذاتي', function () { hp.wrap.classList.add('open'); renderShip(); }],
     ['🌐 حزم مواقع', function () { bp.wrap.classList.add('open'); }]].forEach(function (x) {
      var b = el('button', 'ta22btn', x[0]); b.onclick = x[1]; sec.appendChild(b);
    });
    drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta33 = L;
})();
