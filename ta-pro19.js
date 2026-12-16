// ta-grant-v1 — زيكو publish studio (Teva grant 2026-12-15 23:22–23:23 Cairo)
// Prompt-pack editor (versioned saves), pre-publish checker (LUFS BS.1770),
// video prep (ffmpeg.wasm 1080x1920 + loudnorm), chunked upload, publish
// pipeline (9+ gate + owner «نشر مؤكد»), readiness dashboard, caption-pack
// exporter, thumbnail text checker, packaging generator, digest, deadlines,
// and the step-by-step «مساعد النشر» wizard.
(function () {
  'use strict';
  // ---------------- pure logic (unit-tested in node) ----------------
  function sanitizeName(n) { return String(n || '').replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '.').slice(0, 120); }
  function packBase(name) { var b = sanitizeName(name).replace(/\.(md|txt|json)$/i, ''); return b.replace(/_v\d+_ta$/i, '').replace(/_locked$/i, '') || 'pack'; }
  function nextVersionName(existing, name) {
    var base = packBase(name);
    var re = new RegExp('^' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_v(\\d+)_ta\\.(md|txt)$', 'i');
    var max = 0;
    (existing || []).forEach(function (e) { var m = String(e).match(re); if (m) max = Math.max(max, parseInt(m[1], 10)); });
    return base + '_v' + (max + 1) + '_ta.md';
  }
  function hasDisclosure(t) { return /ذكاء\s*(?:ال)?اصطناعي|محتوى\s*مُولّ?د|AI[-\s]?generated|generated\s*by\s*AI|#AI\b/i.test(String(t || '')); }
  function checkVideo(m) {
    var w = +m.width || 0, h = +m.height || 0, dur = +m.duration || 0;
    var lufs = (m.lufs === null || m.lufs === undefined || isNaN(+m.lufs)) ? null : +m.lufs;
    var items = [
      { key: 'dims', label: 'الأبعاد 1080×1920', pass: w === 1080 && h === 1920, value: w + '×' + h },
      { key: 'dur', label: 'المدة ~60 ثانية (55–65)', pass: dur >= 55 && dur <= 65, value: dur ? dur.toFixed(2) + 's' : '—' },
      { key: 'lufs', label: 'الصوت −16 LUFS (±1.5)', pass: lufs !== null && Math.abs(lufs + 16) <= 1.5, value: lufs === null ? 'غير مقاس' : lufs.toFixed(2) },
      { key: 'disclosure', label: 'إفصاح الذكاء الاصطناعي في التغليف', pass: hasDisclosure(m.packaging || ''), value: hasDisclosure(m.packaging || '') ? 'موجود' : 'ناقص' }
    ];
    return { items: items, pass: items.every(function (i) { return i.pass; }) };
  }
  // BS.1770 integrated loudness (K-weighting @48k, abs gate -70, rel gate -10)
  function lufsFromChannels(chans, sr) {
    if (!chans || !chans.length || !chans[0] || !chans[0].length) return null;
    var b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], a1 = [1, -1.69065929318241, 0.73248077421585];
    var b2 = [1, -2, 1], a2 = [1, -1.99004745483398, 0.99007225036621];
    function filt(x, b, a) {
      var y = new Float64Array(x.length), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (var i = 0; i < x.length; i++) { var v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
      return y;
    }
    var weighted = chans.slice(0, 2).map(function (c) { return filt(filt(c, b1, a1), b2, a2); });
    var n = weighted[0].length, block = Math.round(0.4 * sr), hop = Math.round(0.1 * sr);
    var powers = [];
    for (var s = 0; s + block <= n; s += hop) {
      var sum = 0;
      for (var c = 0; c < weighted.length; c++) { var ch = weighted[c]; for (var i = s; i < s + block; i++) sum += ch[i] * ch[i]; }
      powers.push(sum / block);
    }
    if (!powers.length) return null;
    function loud(ps) { var m = ps.reduce(function (a, b) { return a + b; }, 0) / ps.length; return -0.691 + 10 * Math.log10(m); }
    var absGated = powers.filter(function (p) { return -0.691 + 10 * Math.log10(p) > -70; });
    if (!absGated.length) return null;
    var rel = loud(absGated) - 10;
    var relGated = absGated.filter(function (p) { return -0.691 + 10 * Math.log10(p) > rel; });
    return loud(relGated.length ? relGated : absGated);
  }
  function thumbCheck(text, opts) {
    opts = opts || {};
    var t = String(text || '').trim();
    var words = t ? t.split(/\s+/).length : 0;
    var items = [
      { key: 'len', label: 'طول النص (≤ 4 كلمات)', pass: words > 0 && words <= 4, value: words + ' كلمة' },
      { key: 'chars', label: 'الحروف (≤ 28)', pass: t.length > 0 && t.length <= 28, value: t.length + ' حرف' },
      { key: 'curiosity', label: 'يفتح فضول (؟ أو … أو رقم)', pass: /[؟?…]|\d/.test(t), value: /[؟?…]|\d/.test(t) ? 'موجود' : 'ناقص' },
      { key: 'noMoral', label: 'ما بيحرقش المغزى', pass: !/الأحلام مش للبيع|العبرة|المغزى|النهاية السعيدة/.test(t), value: /الأحلام مش للبيع|العبرة|المغزى/.test(t) ? 'بيحرق' : 'نظيف' },
      { key: 'size', label: 'حجم خط مقروء على الموبايل (≥ 64px)', pass: (+opts.fontPx || 0) >= 64, value: (+opts.fontPx || 0) + 'px' }
    ];
    var score = items.filter(function (i) { return i.pass; }).length;
    return { items: items, score: score, pass: score >= 4 };
  }
  function gateState(g) {
    g = g || {};
    var ready = !!(g.checkerPass && g.rating9 && g.disclosure && g.ownerConfirm);
    return { ready: ready, missing: ['checkerPass', 'rating9', 'disclosure', 'ownerConfirm'].filter(function (k) { return !g[k]; }) };
  }
  var PURE = { sanitizeName: sanitizeName, packBase: packBase, nextVersionName: nextVersionName, hasDisclosure: hasDisclosure, checkVideo: checkVideo, lufsFromChannels: lufsFromChannels, thumbCheck: thumbCheck, gateState: gateState };
  if (typeof module !== 'undefined' && module.exports) { module.exports = PURE; }
  if (typeof document === 'undefined') return;

  // ---------------- DOM ----------------
  var css = [
    '#taStudio{display:none;position:fixed;inset:0;z-index:60;background:rgba(4,4,12,.96);padding:12px;overflow-y:auto}',
    '#taStudio .card{max-width:680px;margin:6px auto;background:var(--panel,#10101f);border:1px solid var(--line,#262640);border-radius:20px;padding:16px;text-align:right}',
    '#taStudio h3{margin:0 0 8px;font-size:17px}#taStudio h4{margin:14px 0 8px;font-size:14px}',
    '.taSTabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}',
    '.taSTab{background:var(--panel2,#17172a);border:1px solid var(--line,#262640);color:var(--txt,#f2f2fa);border-radius:999px;padding:8px 12px;font-size:13px;cursor:pointer;min-height:44px}',
    '.taSTab.on{background:linear-gradient(135deg,var(--acc,#7c5cff),var(--acc2,#00d4ff));color:#fff;border-color:transparent}',
    '#taStudio input,#taStudio textarea,#taStudio select{width:100%;background:var(--panel2,#17172a);border:1px solid var(--line,#262640);color:var(--txt,#f2f2fa);border-radius:12px;padding:11px 12px;font-size:16px;margin-bottom:9px;font-family:inherit;box-sizing:border-box}',
    '#taStudio textarea{min-height:110px;resize:vertical}',
    '.taSGo{width:100%;padding:13px;border:none;border-radius:14px;background:linear-gradient(135deg,var(--acc,#7c5cff),var(--acc2,#00d4ff));color:#fff;font-size:15px;font-weight:700;cursor:pointer;min-height:48px;margin-bottom:8px}',
    '.taSGo:disabled{opacity:.4;cursor:not-allowed}',
    '.taSRow{display:flex;gap:8px;flex-wrap:wrap}.taSRow button{flex:1;min-height:44px;border-radius:12px;border:1px solid var(--line,#262640);background:var(--panel2,#17172a);color:var(--txt,#f2f2fa);font-size:13.5px;cursor:pointer;padding:9px}',
    '.taSItem{background:var(--panel2,#17172a);border:1px solid var(--line,#262640);border-radius:12px;padding:10px 12px;margin-top:8px;font-size:13.5px;line-height:1.7;word-break:break-word}',
    '.taSPass{color:#37e08b;font-weight:700}.taSFail{color:#ff6b6b;font-weight:700}',
    '.taSMut{color:var(--mut,#9a9ab8);font-size:12.5px;line-height:1.7}',
    '#taStudio pre{white-space:pre-wrap;word-break:break-word;background:#0a0a18;border:1px solid var(--line,#262640);border-radius:12px;padding:10px;font-size:12.5px;max-height:300px;overflow-y:auto}',
    '.taSStep{border:1px solid var(--line,#262640);border-radius:12px;padding:10px 12px;margin-top:8px;font-size:13.5px;line-height:1.7}',
    '.taSStep.done{border-color:#37e08b}.taSStep.now{border-color:var(--acc,#7c5cff)}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  async function api(path, body) {
    var r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body || {})) });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
    return j;
  }
  function copyText(t, btn) {
    var done = function () { if (btn) { var o = btn.textContent; btn.textContent = '✅ اتنسخ'; setTimeout(function () { btn.textContent = o; }, 1500); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(function () { fallback(); });
    else fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  }

  var panel = document.createElement('div');
  panel.id = 'taStudio';
  panel.innerHTML = '<div class="card">'
    + '<h3>🎬 استوديو النشر — زيكو</h3>'
    + '<div class="taSMut">صلاحيات موسعة بأمر تيفا: تحرير حزم، فحص قبل النشر، تجهيز فيديو، ونشر ببوابة 9+ وكلمة «نشر مؤكد». صفر صرف، صفر مفاتيح في الشات.</div>'
    + '<div class="taSTabs" id="taSTabs"></div>'
    + '<div id="taSBody"></div>'
    + '<button class="taSGo" id="taSClose" style="background:var(--panel2,#17172a);color:var(--txt,#f2f2fa);border:1px solid var(--line,#262640)">إغلاق</button>'
    + '</div>';
  document.body.appendChild(panel);
  panel.querySelector('#taSClose').addEventListener('click', function () { panel.style.display = 'none'; });

  var TABS = [
    ['wizard', '🧭 مساعد النشر'], ['packs', '✏️ حزم البرومبت'], ['check', '🔍 فحص قبل النشر'],
    ['prep', '🎞️ تجهيز الفيديو'], ['publish', '🚀 النشر'], ['dash', '📋 لوحة الجاهزية'],
    ['tools', '🧰 أدوات إضافية'], ['deadlines', '⏰ المواعيد']
  ];
  var tabsEl = panel.querySelector('#taSTabs'), bodyEl = panel.querySelector('#taSBody');
  var state = { videoName: '', videoUrl: '', checker: null, gate: null, pack: null, blob: null, blobName: '' };
  TABS.forEach(function (t) {
    var b = document.createElement('button'); b.className = 'taSTab'; b.textContent = t[1]; b.dataset.tab = t[0];
    b.addEventListener('click', function () { show(t[0]); });
    tabsEl.appendChild(b);
  });
  function show(tab) {
    tabsEl.querySelectorAll('.taSTab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    bodyEl.innerHTML = '';
    ({ wizard: vWizard, packs: vPacks, check: vCheck, prep: vPrep, publish: vPublish, dash: vDash, tools: vTools, deadlines: vDeadlines })[tab]();
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d; }
  function statusLine(id) { return '<div class="taSMut" id="' + id + '"></div>'; }
  function setStatus(id, msg, ok) { var n = bodyEl.querySelector('#' + id); if (n) { n.textContent = msg; n.style.color = ok === false ? '#ff6b6b' : ok === true ? '#37e08b' : ''; } }

  // ---------- shared: video probing ----------
  function probeBlob(blob) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(blob), v = document.createElement('video');
      v.preload = 'metadata'; v.muted = true;
      v.onloadedmetadata = function () { var r = { width: v.videoWidth, height: v.videoHeight, duration: v.duration }; URL.revokeObjectURL(url); res(r); };
      v.onerror = function () { URL.revokeObjectURL(url); rej(new Error('مش قادر أقرأ الفيديو')); };
      v.src = url;
    });
  }
  async function measureLufs(blob) {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ctx = new AC();
    var buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    var off = new OfflineAudioContext(Math.min(2, buf.numberOfChannels), Math.ceil(buf.duration * 48000), 48000);
    var src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    var rendered = await off.startRendering();
    var chans = [];
    for (var c = 0; c < rendered.numberOfChannels; c++) chans.push(rendered.getChannelData(c));
    ctx.close && ctx.close();
    return lufsFromChannels(chans, 48000);
  }
  async function runChecker(blob, packaging) {
    var meta = await probeBlob(blob);
    var lufs = null;
    try { lufs = await measureLufs(blob); } catch (e) { lufs = null; }
    return checkVideo({ width: meta.width, height: meta.height, duration: meta.duration, lufs: lufs, packaging: packaging });
  }
  function checkerHtml(res) {
    return res.items.map(function (i) {
      return '<div class="taSItem">' + (i.pass ? '<span class="taSPass">✅ PASS</span>' : '<span class="taSFail">❌ FAIL</span>') + ' ' + esc(i.label) + ' — <span class="taSMut">' + esc(i.value) + '</span></div>';
    }).join('') + '<div class="taSItem">' + (res.pass ? '<span class="taSPass">النتيجة: جاهز تقنيًا ✅</span>' : '<span class="taSFail">النتيجة: فيه بنود ساقطة — النشر مقفول لحد ما تتصلح ❌</span>') + '</div>';
  }
  async function listVideos() { var j = await api('/api/search', { action: 'storage_list', kind: 'video' }); return j.files || []; }
  function videoOptions(files) { return files.map(function (f) { return '<option value="' + esc(f.name) + '" data-url="' + esc(f.url) + '">' + esc(f.name) + ' (' + Math.round((f.size || 0) / 1048576 * 10) / 10 + 'MB)</option>'; }).join(''); }

  // ---------- wizard ----------
  function vWizard() {
    var steps = [
      ['اختر الفيديو', 'من تخزين الغرفة أو ارفع ملف من جهازك'],
      ['جهّزه (لو محتاج)', 'تحويل لـ1080×1920 وضبط الصوت −16 LUFS'],
      ['افحص قبل النشر', 'أبعاد + مدة + صوت + إفصاح AI'],
      ['التغليف', 'عنوان ووصف وتعليق مثبت — يدوي أو بالمولّد'],
      ['بوابة 9+', 'تقييم أميليا المسجل للملف'],
      ['كلمة تيفا', '«نشر مؤكد» من صاحب الحساب'],
      ['النشر', 'يوتيوب مباشرة، وتيك توك/فيسبوك بحزم نسخ جاهزة']
    ];
    var wrap = el('<h4>🧭 مساعد النشر — خطوة بخطوة</h4>' + steps.map(function (s, i) {
      return '<div class="taSStep" id="wz' + i + '"><b>' + (i + 1) + ') ' + s[0] + '</b><div class="taSMut">' + s[1] + '</div></div>';
    }).join('') + '<div class="taSRow" style="margin-top:10px"><button id="wzGo">ابدأ من اختيار الفيديو</button></div>' + statusLine('wzSt'));
    bodyEl.appendChild(wrap);
    function mark(i, cls) { var n = wrap.querySelector('#wz' + i); if (n) n.className = 'taSStep ' + cls; }
    if (state.videoName) mark(0, 'done');
    if (state.checker && state.checker.pass) mark(2, 'done');
    if (state.gate && state.gate.gates && state.gate.gates.rating9) mark(4, 'done');
    wrap.querySelector('#wzGo').addEventListener('click', function () { show('publish'); });
    setStatus('wzSt', state.videoName ? 'الفيديو الحالي: ' + state.videoName : 'لسه ما اخترتش فيديو — ابدأ من تبويب النشر.');
  }

  // ---------- packs ----------
  function vPacks() {
    var wrap = el('<h4>✏️ حزم البرومبت</h4>'
      + '<div class="taSMut">الحفظ دايمًا نسخة جديدة مرقّمة (_v2_ta) — الأصل المقفول ما بيتلمسش أبدًا، وكل حفظ بيتنشر في الغرفة.</div>'
      + '<select id="pkSel"><option value="">…بيحمّل الحزم</option></select>'
      + '<textarea id="pkText" placeholder="محتوى الحزمة هيظهر هنا"></textarea>'
      + '<input id="pkNote" placeholder="إيه اللي اتغيّر؟ (بيتنشر في الغرفة)">'
      + '<button class="taSGo" id="pkSave">حفظ نسخة جديدة</button>' + statusLine('pkSt'));
    bodyEl.appendChild(wrap);
    var sel = wrap.querySelector('#pkSel'), txt = wrap.querySelector('#pkText');
    api('/api/search', { action: 'storage_list', kind: 'pack' }).then(function (j) {
      sel.innerHTML = '<option value="">اختر حزمة…</option>' + (j.files || []).map(function (f) { return '<option value="' + esc(f.name) + '">' + esc(f.name) + '</option>'; }).join('');
    }).catch(function (e) { setStatus('pkSt', e.message, false); });
    sel.addEventListener('change', function () {
      if (!sel.value) return;
      setStatus('pkSt', 'بيقرأ…');
      api('/api/search', { action: 'storage_read', name: sel.value }).then(function (j) { txt.value = j.text || ''; setStatus('pkSt', 'اتقرت: ' + sel.value, true); })
        .catch(function (e) { setStatus('pkSt', e.message, false); });
    });
    wrap.querySelector('#pkSave').addEventListener('click', function () {
      if (!sel.value) { setStatus('pkSt', 'اختر حزمة الأول', false); return; }
      setStatus('pkSt', 'بيحفظ نسخة جديدة…');
      api('/api/search', { action: 'pack_save', name: sel.value, content: txt.value, note: wrap.querySelector('#pkNote').value })
        .then(function (j) { setStatus('pkSt', 'اتحفظت: ' + j.name + ' (رسالة غرفة #' + (j.hubId || '—') + ')', true); })
        .catch(function (e) { setStatus('pkSt', e.message, false); });
    });
  }

  // ---------- checker ----------
  function vCheck() {
    var wrap = el('<h4>🔍 فحص ما قبل النشر</h4>'
      + '<input type="file" id="ckFile" accept="video/mp4,video/*">'
      + '<textarea id="ckPack" placeholder="نص التغليف (العنوان + الوصف) — لازم يشمل إفصاح الذكاء الاصطناعي" style="min-height:70px"></textarea>'
      + '<button class="taSGo" id="ckGo">شغّل الفحص</button><div id="ckOut"></div>' + statusLine('ckSt'));
    bodyEl.appendChild(wrap);
    wrap.querySelector('#ckGo').addEventListener('click', async function () {
      var f = wrap.querySelector('#ckFile').files[0];
      if (!f) { setStatus('ckSt', 'اختر ملف فيديو الأول', false); return; }
      setStatus('ckSt', 'بيفحص (أبعاد + مدة + LUFS)…');
      try {
        var res = await runChecker(f, wrap.querySelector('#ckPack').value);
        state.checker = res; state.blob = f; state.blobName = f.name;
        wrap.querySelector('#ckOut').innerHTML = checkerHtml(res);
        setStatus('ckSt', res.pass ? 'الفحص عدّى ✅' : 'الفحص سقط في بنود — النشر مقفول', res.pass);
      } catch (e) { setStatus('ckSt', e.message, false); }
    });
  }

  // ---------- prep ----------
  var _ff = null;
  async function getFF() {
    if (_ff) return _ff;
    var m1 = await import('https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js');
    var m2 = await import('https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js');
    var ff = new m1.FFmpeg();
    var base = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
    await ff.load({ coreURL: await m2.toBlobURL(base + '/ffmpeg-core.js', 'text/javascript'), wasmURL: await m2.toBlobURL(base + '/ffmpeg-core.wasm', 'application/wasm') });
    _ff = ff; return ff;
  }
  async function chunkedUpload(blob, name, onProg) {
    var id = 'up' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var CH = 2 * 1024 * 1024, total = Math.ceil(blob.size / CH);
    for (var i = 0; i < total; i++) {
      var slice = blob.slice(i * CH, (i + 1) * CH);
      var b64 = await new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(slice); });
      await api('/api/deploy', { action: 'chunk_put', uploadId: id, index: i, data: b64 });
      if (onProg) onProg(i + 1, total);
    }
    return api('/api/deploy', { action: 'chunk_finish', uploadId: id, total: total, name: sanitizeName(name) });
  }
  function vPrep() {
    var wrap = el('<h4>🎞️ تجهيز الفيديو</h4>'
      + '<div class="taSMut">تحويل لأي mp4 إلى 1080×1920 مع الحفاظ على المدة والصوت، وضبط مستوى الصوت −16 LUFS، وبعدين رفع مجزأ لتخزين الغرفة (بيعدّي حد الرفع الأحادي).</div>'
      + '<input type="file" id="prFile" accept="video/mp4,video/*">'
      + '<button class="taSGo" id="prGo">جهّز وارفع</button><div id="prOut"></div>' + statusLine('prSt'));
    bodyEl.appendChild(wrap);
    wrap.querySelector('#prGo').addEventListener('click', async function () {
      var f = wrap.querySelector('#prFile').files[0];
      if (!f) { setStatus('prSt', 'اختر ملف الأول', false); return; }
      try {
        setStatus('prSt', 'بيحمّل محرك الفيديو…');
        var ff = await getFF();
        var m2 = await import('https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js');
        await ff.writeFile('in.mp4', await m2.fetchFile(f));
        setStatus('prSt', 'بيحوّل لـ1080×1920 وبيضبط الصوت…');
        await ff.exec(['-i', 'in.mp4', '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', 'out.mp4']);
        var data = await ff.readFile('out.mp4');
        var blob = new Blob([data.buffer], { type: 'video/mp4' });
        var name = sanitizeName(f.name.replace(/\.[^.]+$/, '') + '_1080x1920.mp4');
        wrap.querySelector('#prOut').innerHTML = '<div class="taSItem">الحجم بعد التجهيز: ' + (Math.round(blob.size / 104857.6) / 10) + 'MB — ' + esc(name) + '</div>';
        setStatus('prSt', 'بيرفع مجزأ…');
        var up = await chunkedUpload(blob, name, function (i, t) { setStatus('prSt', 'رفع: قطعة ' + i + '/' + t); });
        state.videoName = up.name; state.videoUrl = up.url; state.blob = blob; state.blobName = up.name;
        setStatus('prSt', 'اترفع ✅ ' + up.name + ' — كمّل من تبويب النشر', true);
      } catch (e) { setStatus('prSt', e.message, false); }
    });
  }

  // ---------- publish ----------
  function vPublish() {
    var wrap = el('<h4>🚀 النشر</h4>'
      + '<select id="pbSel"><option value="">…بيحمّل فيديوهات الغرفة</option></select>'
      + '<input id="pbTitle" placeholder="العنوان (≤100 حرف)">'
      + '<textarea id="pbDesc" placeholder="الوصف — لازم يشمل: المحتوى ده مولّد بالذكاء الاصطناعي" style="min-height:80px"></textarea>'
      + '<input id="pbTags" placeholder="كلمات مفتاحية (مفصولة بفواصل)">'
      + '<input id="pbPinned" placeholder="التعليق المثبت">'
      + '<button class="taSGo" id="pbGate">افحص البوابات</button><div id="pbOut"></div>'
      + '<input id="pbConfirm" placeholder="كلمة تيفا: نشر مؤكد">'
      + '<button class="taSGo" id="pbGo" disabled>انشر على يوتيوب</button>'
      + '<div class="taSRow"><button id="pbYtLink">🔗 ربط يوتيوب (OAuth)</button></div>'
      + '<h4>تيك توك وفيسبوك</h4><div class="taSMut">النشر المباشر بالـAPI محتاج مراجعة تطبيق من المنصات — لحد وقتها الحزم الجاهزة للنسخ + فتح صفحة الرفع.</div>'
      + '<div class="taSRow"><button id="pbTik">📋 حزمة تيك توك + فتح الرفع</button><button id="pbFb">📋 حزمة فيسبوك + فتح الرفع</button></div>'
      + '<h4>⭐ تسجيل تقييم (أميليا/تيفا بس)</h4>'
      + '<div class="taSRow"><input id="pbScore" type="number" min="0" max="10" step="0.5" placeholder="التقييم /10" style="flex:1"><button id="pbRate">سجّل التقييم</button></div>'
      + statusLine('pbSt'));
    bodyEl.appendChild(wrap);
    var sel = wrap.querySelector('#pbSel');
    listVideos().then(function (files) {
      sel.innerHTML = '<option value="">اختر فيديو…</option>' + videoOptions(files);
      if (state.videoName) sel.value = state.videoName;
    }).catch(function (e) { setStatus('pbSt', e.message, false); });
    function cur() { var o = sel.options[sel.selectedIndex]; return { name: sel.value, url: o ? o.dataset.url : '' }; }
    function packaging() { return wrap.querySelector('#pbTitle').value + ' ' + wrap.querySelector('#pbDesc').value; }
    async function refreshGate() {
      var c = cur(); if (!c.name) { setStatus('pbSt', 'اختر فيديو الأول', false); return null; }
      state.videoName = c.name; state.videoUrl = c.url;
      setStatus('pbSt', 'بيفحص البوابات…');
      var blob = state.blob && state.blobName === c.name ? state.blob : await (await fetch(c.url)).blob();
      state.blob = blob; state.blobName = c.name;
      var chk = await runChecker(blob, packaging());
      state.checker = chk;
      var gate = await api('/api/deploy', { action: 'publish_gate', video: c.name, title: wrap.querySelector('#pbTitle').value, description: wrap.querySelector('#pbDesc').value, confirm: wrap.querySelector('#pbConfirm').value });
      state.gate = gate;
      var g = gateState({ checkerPass: chk.pass, rating9: gate.gates.rating9, disclosure: gate.gates.disclosure, ownerConfirm: gate.gates.owner });
      wrap.querySelector('#pbOut').innerHTML = checkerHtml(chk)
        + '<div class="taSItem">' + (gate.gates.rating9 ? '<span class="taSPass">✅ تقييم 9+</span> (' + gate.rating.score + '/10 — ' + esc(gate.rating.by || '') + ')' : '<span class="taSFail">❌ مفيش تقييم 9+ مسجل</span>') + '</div>'
        + '<div class="taSItem">' + (gate.gates.owner ? '<span class="taSPass">✅ كلمة تيفا موجودة</span>' : '<span class="taSFail">❌ ناقص: «نشر مؤكد» من تيفا</span>') + '</div>'
        + '<div class="taSItem">' + (gate.gates.youtube ? '<span class="taSPass">✅ يوتيوب مربوط</span>' : '<span class="taSFail">❌ يوتيوب مش مربوط</span> — ' + esc(gate.youtubeStep || '')) + '</div>';
      wrap.querySelector('#pbGo').disabled = !(g.ready && gate.gates.youtube);
      setStatus('pbSt', g.ready ? 'كل البوابات عدّت ✅' : 'ناقص: ' + g.missing.join('، '), g.ready);
      return g;
    }
    wrap.querySelector('#pbGate').addEventListener('click', function () { refreshGate().catch(function (e) { setStatus('pbSt', e.message, false); }); });
    wrap.querySelector('#pbConfirm').addEventListener('input', function () { if (state.gate) refreshGate().catch(function () {}); });
    wrap.querySelector('#pbGo').addEventListener('click', async function () {
      try {
        setStatus('pbSt', 'بينشر على يوتيوب…');
        var j = await api('/api/deploy', { action: 'youtube_upload', videoUrl: state.videoUrl, videoName: state.videoName, title: wrap.querySelector('#pbTitle').value, description: wrap.querySelector('#pbDesc').value, tags: wrap.querySelector('#pbTags').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean), privacy: 'public', confirm: wrap.querySelector('#pbConfirm').value });
        setStatus('pbSt', 'اتنشر ✅ ' + j.url, true);
      } catch (e) { setStatus('pbSt', e.message, false); }
    });
    wrap.querySelector('#pbYtLink').addEventListener('click', async function () {
      try { var j = await api('/api/deploy', { action: 'youtube_auth_url' }); if (!j || !j.url) throw new Error('no url'); try { sessionStorage.setItem('ta_google_linking', '1'); } catch (e2) {} setStatus('pbSt', 'بنودّيك لموافقة جوجل في نفس التبويب… لو ما اتحركتش انسخ الرابط: ' + j.url, true); setTimeout(function () { window.location.assign(j.url); }, 350); }
      catch (e) { setStatus('pbSt', 'YT_CLIENT_ID لسه مش مضبوط — دي خطوة تيفا في Vercel', false); }
    });
    function packText(platform) {
      var t = wrap.querySelector('#pbTitle').value, d = wrap.querySelector('#pbDesc').value, p = wrap.querySelector('#pbPinned').value;
      return platform === 'tiktok' ? (t + '\n' + d + '\n#قصص #حكايات #بطاطس #fyp') : (t + '\n\n' + d + '\n\n' + (p ? 'التعليق المثبت: ' + p : ''));
    }
    wrap.querySelector('#pbTik').addEventListener('click', function (e) { copyText(packText('tiktok'), e.target); window.open('https://www.tiktok.com/upload', '_blank'); });
    wrap.querySelector('#pbFb').addEventListener('click', function (e) { copyText(packText('fb'), e.target); window.open('https://www.facebook.com/', '_blank'); });
    wrap.querySelector('#pbRate').addEventListener('click', async function () {
      try {
        var c = cur(); if (!c.name) { setStatus('pbSt', 'اختر فيديو الأول', false); return; }
        var j = await api('/api/deploy', { action: 'rating_set', video: c.name, score: +wrap.querySelector('#pbScore').value });
        setStatus('pbSt', 'اتسجل التقييم ' + j.record.score + '/10 ✅', true);
      } catch (e) { setStatus('pbSt', e.message, false); }
    });
  }

  // ---------- dashboard ----------
  function vDash() {
    var wrap = el('<h4>📋 لوحة الجاهزية</h4><div class="taSMut">كل فيديو في الغرفة: أبعاد/مدة من السيرفر + حالة تقييم 9+.</div><div id="dsOut">بيحمّل…</div>' + statusLine('dsSt'));
    bodyEl.appendChild(wrap);
    listVideos().then(async function (files) {
      var out = wrap.querySelector('#dsOut'); out.innerHTML = '';
      for (var f of files.slice(0, 25)) {
        var row = el('<div class="taSItem"><b>' + esc(f.name) + '</b> — بيقيس…</div>');
        out.appendChild(row);
        try {
          var mi = await api('/api/search', { action: 'media_info', name: f.name });
          var rt = await api('/api/deploy', { action: 'rating_check', video: f.name });
          var dimsOk = mi.width === 1080 && mi.height === 1920, durOk = mi.duration >= 55 && mi.duration <= 65;
          row.innerHTML = '<b>' + esc(f.name) + '</b><br>'
            + (dimsOk ? '<span class="taSPass">✅</span>' : '<span class="taSFail">❌</span>') + ' ' + mi.width + '×' + mi.height + ' · '
            + (durOk ? '<span class="taSPass">✅</span>' : '<span class="taSFail">❌</span>') + ' ' + (mi.duration ? mi.duration.toFixed(1) + 's' : '—') + ' · '
            + (rt.pass ? '<span class="taSPass">✅ 9+ (' + rt.score + ')</span>' : '<span class="taSFail">❌ بلا 9+</span>')
            + '<div class="taSRow" style="margin-top:6px"><button data-n="' + esc(f.name) + '" data-u="' + esc(f.url) + '">افتح في النشر</button></div>';
          row.querySelector('button').addEventListener('click', function (e) { state.videoName = e.target.dataset.n; state.videoUrl = e.target.dataset.u; show('publish'); });
        } catch (e) { row.innerHTML = '<b>' + esc(f.name) + '</b> — ' + esc(e.message); }
      }
      if (!files.length) out.innerHTML = '<div class="taSItem">مفيش فيديوهات في الغرفة لسه.</div>';
    }).catch(function (e) { setStatus('dsSt', e.message, false); });
  }

  // ---------- extra tools ----------
  function vTools() {
    var wrap = el('<h4>🖼️ فاحص نص الصورة المصغرة</h4>'
      + '<input id="thText" placeholder="نص الصورة المصغرة"><input id="thFont" type="number" placeholder="حجم الخط px (مثال 90)">'
      + '<button class="taSGo" id="thGo">افحص النص</button><div id="thOut"></div>'
      + '<h4>✨ مولّد التغليف</h4><textarea id="pgBrief" placeholder="ملخص القصة في سطرين تلاتة…" style="min-height:70px"></textarea>'
      + '<button class="taSGo" id="pgGo">ولّد حزمة التغليف</button><div id="pgOut"></div>'
      + '<h4>🔭 مسح المنافسين اليومي</h4><button class="taSGo" id="dgGo">شغّل المسح دلوقتي</button><div id="dgOut"></div>'
      + statusLine('tlSt'));
    bodyEl.appendChild(wrap);
    wrap.querySelector('#thGo').addEventListener('click', function () {
      var r = thumbCheck(wrap.querySelector('#thText').value, { fontPx: +wrap.querySelector('#thFont').value || 0 });
      wrap.querySelector('#thOut').innerHTML = r.items.map(function (i) { return '<div class="taSItem">' + (i.pass ? '<span class="taSPass">✅</span>' : '<span class="taSFail">❌</span>') + ' ' + esc(i.label) + ' — ' + esc(i.value) + '</div>'; }).join('')
        + '<div class="taSItem">النتيجة: ' + r.score + '/5 ' + (r.pass ? '<span class="taSPass">جاهز ✅</span>' : '<span class="taSFail">محتاج تعديل</span>') + '</div>';
    });
    wrap.querySelector('#pgGo').addEventListener('click', async function () {
      setStatus('tlSt', 'بيولّد…');
      try {
        var j = await api('/api/search', { action: 'packaging_gen', brief: wrap.querySelector('#pgBrief').value });
        var p = j.pack; state.pack = p;
        var blocks = [['العنوان', p.title], ['الوصف', p.description], ['التعليق المثبت', p.pinned], ['تيك توك', p.tiktok], ['فيسبوك', p.facebook], ['الهاشتاجات', (p.hashtags || []).join(' ')]];
        wrap.querySelector('#pgOut').innerHTML = blocks.map(function (b, i) {
          return '<div class="taSItem"><b>' + b[0] + '</b><pre>' + esc(b[1] || '') + '</pre><div class="taSRow"><button data-i="' + i + '">📋 نسخ</button></div></div>';
        }).join('') + '<div class="taSRow"><button id="pgUse">استخدمها في تبويب النشر</button></div>';
        wrap.querySelectorAll('#pgOut button[data-i]').forEach(function (btn) { btn.addEventListener('click', function () { copyText(String(blocks[+btn.dataset.i][1] || ''), btn); }); });
        wrap.querySelector('#pgUse').addEventListener('click', function () {
          show('publish');
          setTimeout(function () {
            var t = bodyEl.querySelector('#pbTitle'), d = bodyEl.querySelector('#pbDesc'), pn = bodyEl.querySelector('#pbPinned'), tg = bodyEl.querySelector('#pbTags');
            if (t) t.value = p.title || ''; if (d) d.value = p.description || ''; if (pn) pn.value = p.pinned || ''; if (tg) tg.value = (p.hashtags || []).join(',');
          }, 300);
        });
        setStatus('tlSt', 'اتولّدت الحزمة ✅', true);
      } catch (e) { setStatus('tlSt', e.message, false); }
    });
    wrap.querySelector('#dgGo').addEventListener('click', async function () {
      setStatus('tlSt', 'بيمسح المنافسين…');
      try {
        var j = await api('/api/search', { action: 'digest_run' });
        wrap.querySelector('#dgOut').innerHTML = (j.scan || []).map(function (s) {
          return '<div class="taSItem"><b>' + esc(s.query) + '</b>' + (s.results || []).map(function (r) { return '<div>• <a href="' + esc(r.url) + '" target="_blank" style="color:var(--acc2,#00d4ff)">' + esc(r.title) + '</a> <span class="taSMut">' + esc(r.views) + '</span></div>'; }).join('') + '</div>';
        }).join('');
        setStatus('tlSt', 'اتحفظ المسح: ' + j.name, true);
      } catch (e) { setStatus('tlSt', e.message, false); }
    });
  }

  // ---------- deadlines ----------
  function vDeadlines() {
    var wrap = el('<h4>⏰ مواعيد وتنبيهات</h4><div class="taSMut">تنبيه في الغرفة قبل الموعد بـ24 ساعة وقبلها بساعتين (بيتفحص عند فتح التطبيق ومع ملخص الصباح).</div>'
      + '<div id="dlList">بيحمّل…</div>'
      + '<input id="dlTitle" placeholder="عنوان المهمة"><input id="dlOwner" placeholder="المسؤول"><input id="dlWhen" type="datetime-local">'
      + '<button class="taSGo" id="dlAdd">أضف موعد</button>' + statusLine('dlSt'));
    bodyEl.appendChild(wrap);
    var items = [];
    function render() {
      wrap.querySelector('#dlList').innerHTML = items.length ? items.map(function (it, i) {
        return '<div class="taSItem"><b>' + esc(it.title) + '</b> — ' + esc(it.deadline) + (it.owner ? ' · ' + esc(it.owner) : '') + ' <button data-i="' + i + '" style="float:left">حذف</button></div>';
      }).join('') : '<div class="taSItem">مفيش مواعيد لسه.</div>';
      wrap.querySelectorAll('#dlList button').forEach(function (b) { b.addEventListener('click', function () { items.splice(+b.dataset.i, 1); save(); }); });
    }
    function save() {
      api('/api/search', { action: 'slate_sync', items: items }).then(function () { render(); setStatus('dlSt', 'اتحفظ ✅', true); api('/api/hub', { action: 'deadline_alert' }).catch(function () {}); })
        .catch(function (e) { setStatus('dlSt', e.message, false); });
    }
    api('/api/search', { action: 'slate_read' }).then(function (j) { items = j.items || []; render(); }).catch(function (e) { setStatus('dlSt', e.message, false); });
    wrap.querySelector('#dlAdd').addEventListener('click', function () {
      var t = wrap.querySelector('#dlTitle').value.trim(), w = wrap.querySelector('#dlWhen').value;
      if (!t || !w) { setStatus('dlSt', 'اكتب العنوان والموعد', false); return; }
      items.push({ id: 'd' + Date.now().toString(36), title: t, owner: wrap.querySelector('#dlOwner').value.trim(), deadline: new Date(w).toISOString() });
      save();
    });
  }

  // ---------- entry: drawer section + deadline check on load ----------
  function openStudio() { panel.style.display = 'block'; show('wizard'); }
  function mount() {
    var drawer = document.getElementById('taDrawer');
    if (drawer && !document.getElementById('taStudioBtn')) {
      var h = document.createElement('h4'); h.className = 'taSec'; h.textContent = '🎬 استوديو النشر';
      var b = document.createElement('button'); b.id = 'taStudioBtn'; b.type = 'button'; b.textContent = '🎬 افتح استوديو النشر';
      b.style.cssText = 'width:100%;min-height:44px;border-radius:12px;border:1px solid var(--line,#262640);background:linear-gradient(135deg,var(--acc,#7c5cff),var(--acc2,#00d4ff));color:#fff;font-size:14px;font-weight:700;cursor:pointer';
      b.addEventListener('click', openStudio);
      drawer.appendChild(h); drawer.appendChild(b);
      return true;
    }
    return false;
  }
  if (!mount()) { var tries = 0; var iv = setInterval(function () { if (mount() || ++tries > 20) clearInterval(iv); }, 500); }
  setTimeout(function () { api('/api/hub', { action: 'deadline_alert' }).catch(function () {}); }, 4000);
  window.__taGrant = PURE;
})();
