// ta-fileup-v2 — direct-send file upload + deep understanding + panel fix
// (Teva order 2026-12-16 20:58 with screenshot: «خلي اضافة ملف يترسل علي
// طولي مش يجبلي ديت وحسني بحسه وفهمه اكتر انه يفهم فيها اي»).
// 1) Direct send: picking a file sends it into the chat immediately
//    (WhatsApp-style attach) — user bubble first, no panel steps, no
//    «أربط الملف ده بمشروع؟» gate before sending. Project linking is a
//    one-tap suggestion button under Ziko's reply, never blocking.
// 2) Deeper understanding: after extraction + secret redaction, the text
//    goes through the existing /api/chat model path for a real
//    understanding reply (what it is / what it means for Teva / tasks,
//    deadlines, numbers / which project and why / what Ziko will do
//    with it). Images/screenshots go through /api/vision (Gemini image
//    understanding already in the app) so Ziko reads what he sees.
//    Extractive brief (ta-pro58) stays as facts base + honest fallback.
// 3) Panel overlap fix: ta-pro37 redefined --panel as rgba(20,22,44,.72),
//    so .ta22card (background:var(--panel)) turned translucent and chat
//    text bled through the projects panel. Solid card background +
//    stacking + internal scroll at mobile width.
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-fileup-v2';

  // ---------- pure logic (tested) ----------
  var IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
  var TEXT_EXT = /\.(txt|md|csv|json|pdf|docx|log|xml|html?|ya?ml)$/i;

  L.classifyFile = function (name, mime) {
    var n = String(name || '');
    var m = String(mime || '');
    if (/^image\//.test(m) || IMAGE_EXT.test(n)) return 'image';
    if (/^text\//.test(m) || TEXT_EXT.test(n) || m === 'application/pdf' || /wordprocessingml/.test(m) || m === 'application/json') return 'text';
    return 'unsupported';
  };

  // The direct-send plan: chat first, understanding second, link last.
  // No panel step may appear before the user bubble.
  L.directSendPlan = function (file) {
    var kind = L.classifyFile(file && file.name, file && file.type);
    var steps = ['chat-user-bubble', 'history-push', 'typing-bubble'];
    if (kind === 'image') steps.push('vision-understand');
    else if (kind === 'text') steps.push('extract-redact', 'model-understand');
    else steps.push('honest-unsupported');
    steps.push('chat-reply', 'link-suggestion-buttons');
    return { kind: kind, steps: steps };
  };

  L.fmtSize = function (bytes) {
    var b = Number(bytes) || 0;
    if (b < 1024) return b + ' بايت';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' كيلوبايت';
    return (b / (1024 * 1024)).toFixed(1) + ' ميجابايت';
  };

  L.buildUnderstandPrompt = function (brief, redactedText, projectsCtx) {
    var facts = [];
    if (brief) {
      facts.push('اسم الملف: ' + brief.fileName + ' (' + brief.kindLabel + '، ' + brief.words + ' كلمة)');
      facts.push('العنوان/البداية: ' + brief.whatItIs);
      if (brief.extra) facts.push(brief.extra);
      if (brief.keyFacts && brief.keyFacts.length) facts.push('حقائق مستخرجة: ' + brief.keyFacts.join('؛ '));
      if (brief.tasks && brief.tasks.length) facts.push('مهام مستخرجة: ' + brief.tasks.join('؛ '));
      if (brief.deadlines && brief.deadlines.length) facts.push('مواعيد مستخرجة: ' + brief.deadlines.join('، '));
      if (brief.numbers && brief.numbers.length) facts.push('أرقام مستخرجة: ' + brief.numbers.join('؛ '));
    }
    return 'تيفا رفع لك ملف دلوقتي وعايزك تفهمه بعمق وترد عليه في الشات. رد بالمصري وبصيغة واضحة:\n' +
      '١) الملف ده إيه بالظبط\n٢) معناه لتيفا وإيه أهم ما فيه\n٣) المهام والمواعيد والأرقام اللي تهمه (بالحرف من الملف، ما تخترعش أرقام)\n' +
      '٤) أنهي مشروع من مشاريعه ينتمي له وليه (أو إنه مش تبع مشروع مسجل)\n٥) هتعمل بيه إيه بعد كده\n' +
      'استخدم الحقائق المستخرجة دي كأساس وتحقق منها من النص:\n' + facts.join('\n') +
      (projectsCtx ? '\n\nمشاريع تيفا المسجلة:\n' + projectsCtx : '') +
      '\n\nنص الملف (منقّى من أي أسرار):\n' + String(redactedText || '').slice(0, 6000);
  };

  L.buildVisionPrompt = function (projectsCtx) {
    return 'تيفا رفع لك الصورة/اللقطة دي وعايزك تفهمها بعمق وترد عليه في الشات بالمصري. اعمل الآتي:\n' +
      '١) صِف اللي شايفه في الصورة بالتفصيل\n٢) اقرأ أي نص ظاهر فيها بالحرف (عناوين، أزرار، أرقام، أسماء)\n' +
      '٣) معناها لتيفا وإيه اللي المفروض يتعمل بناءً عليها\n٤) أي مهام أو مواعيد أو أرقام مهمة فيها\n' +
      '٥) أنهي مشروع من مشاريعه تنتمي له وليه (أو إنها مش تبع مشروع مسجل)\n' +
      'ما تخترعش حاجة مش باينة في الصورة.' +
      (projectsCtx ? '\n\nمشاريع تيفا المسجلة:\n' + projectsCtx : '');
  };

  // Model text wins; extractive brief is the honest fallback.
  L.composeReply = function (modelText, brief, briefTextFn, note) {
    var mt = String(modelText || '').trim();
    var out;
    if (mt.length >= 40) out = mt;
    else if (brief && briefTextFn) out = briefTextFn(brief);
    else out = mt || 'وصلني الملف بس ما قدرتش أفهم محتواه كفاية — جرّب نسخة نصية أو صورة أوضح.';
    if (note) out += '\n• ' + note;
    return out;
  };

  L.linkSuggestion = function (brief, projects, matchFn, extraText) {
    if (!brief || !matchFn) return null;
    var hay = brief.fileName + ' ' + brief.whatItIs + ' ' + String(extraText || '').slice(0, 4000);
    var m = matchFn(projects, hay);
    return m && m.project ? m.project : null;
  };

  // ---------- browser side ----------
  if (typeof document === 'undefined') { if (typeof window !== 'undefined') window.__ta60 = L; return; }

  function L58() { return window.__ta58 || null; }
  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  function esc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // --- panel overlap fix + file chip styles ---
  var css = document.createElement('style');
  css.id = 'ta60css';
  css.textContent =
    '.ta22card{background:#10101f!important}' +
    '#ta58panel{z-index:90;background:rgba(4,4,12,.94)}' +
    '#ta58panel .ta22card{background:#10101f!important;backdrop-filter:none;-webkit-backdrop-filter:none;max-height:92dvh;overflow-y:auto;overscroll-behavior:contain;width:100%;max-width:580px;box-sizing:border-box;position:relative}' +
    '#ta58panel .ta22card input,#ta58panel .ta22card textarea{background:#17172a}' +
    '.ta60file{display:flex;gap:10px;align-items:center;text-align:start}' +
    '.ta60file img{max-width:180px;max-height:180px;border-radius:12px;display:block;margin-top:6px}' +
    '.ta60file .fn{font-weight:700;word-break:break-all}' +
    '.ta60file .fs{opacity:.75;font-size:12.5px}' +
    '.ta60links{margin-top:10px;border-top:1px solid var(--line,#262640);padding-top:8px}' +
    '.ta60links .q{font-size:13px;opacity:.85;margin-bottom:6px}' +
    '#ta60attach{font-size:19px}';
  document.head.appendChild(css);

  function histPush(role, content) {
    try {
      if (typeof history !== 'undefined' && Array.isArray(history) && typeof saveHist === 'function') {
        history.push({ role: role, content: content });
        saveHist();
        return;
      }
    } catch (e) {}
    try {
      var h = JSON.parse(localStorage.getItem('zx_hist') || '[]');
      h.push({ role: role, content: content });
      localStorage.setItem('zx_hist', JSON.stringify(h.slice(-40)));
    } catch (e) {}
  }

  function userBubble(file, thumbUrl) {
    var html = '<div class="ta60file"><div>📎</div><div><div class="fn">' + esc(file.name) + '</div><div class="fs">' + esc(L.fmtSize(file.size)) + '</div>' +
      (thumbUrl ? '<img src="' + thumbUrl + '" alt="">' : '') + '</div></div>';
    try { return addMsg('📎 ' + file.name, 'me', html); } catch (e) { return null; }
  }
  function botBubble(text) {
    try { return addMsg(text, 'bot'); } catch (e) { return null; }
  }
  function setBubble(el, text) {
    if (!el) return botBubble(text);
    // keep the copy button (last child appended by addMsg) intact
    var cb = el.querySelector ? el.querySelector('.copybtn') : null;
    el.textContent = text;
    if (cb) el.appendChild(cb);
    el.dataset.raw = text;
    try { var c = document.getElementById('chat'); if (c) c.scrollTop = c.scrollHeight; } catch (e) {}
    return el;
  }

  async function inflate(bytes, format) {
    if (typeof DecompressionStream === 'undefined') return null;
    try {
      var ds = new DecompressionStream(format);
      var stream = new Blob([bytes]).stream().pipeThrough(ds);
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch (e) { return null; }
  }
  async function readTextFile(file) {
    var l58 = L58();
    var name = String(file.name || '').toLowerCase();
    if (name.endsWith('.docx') && l58) {
      var t1 = await l58.parseDocxZip(await file.arrayBuffer(), function (c) { return inflate(c, 'deflate-raw'); });
      return { text: t1 || '', note: t1 ? '' : 'ما قدرتش أستخرج نص من ملف الوورد ده.' };
    }
    if (name.endsWith('.pdf') && l58) {
      var parts = [];
      var chunks = l58.pdfStreamChunks(await file.arrayBuffer());
      for (var i = 0; i < chunks.length; i++) {
        var inf = await inflate(chunks[i], 'deflate');
        var tx = l58.pdfStreamsToText(new TextDecoder('latin1').decode(inf || chunks[i]));
        if (tx) parts.push(tx);
      }
      var t2 = parts.join('\n').trim();
      return { text: t2, note: t2.length >= 40 ? '' : 'نص الـPDF ما اتستخرجش كفاية (ممكن يكون صور ممسوحة) — ارفع صور الصفحات وأنا أقراها بعيني.' };
    }
    return { text: await file.text(), note: '' };
  }

  function fileToDataUrl(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result || '')); };
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }
  // Downscale big photos so the vision payload stays sane (max 1280px, jpeg).
  async function imagePayload(file) {
    var dataUrl = await fileToDataUrl(file);
    try {
      var img = await new Promise(function (res, rej) {
        var i = new Image();
        var done = false;
        var to = setTimeout(function () { if (!done) { done = true; rej(new Error('image load timeout')); } }, 3000);
        i.onload = function () { if (!done) { done = true; clearTimeout(to); res(i); } };
        i.onerror = function (e) { if (!done) { done = true; clearTimeout(to); rej(e); } };
        i.src = dataUrl;
      });
      var max = 1568;
      var scale = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      if (scale < 1 || (file.size || 0) > 250000) {
        var cv = document.createElement('canvas');
        cv.width = Math.round((img.naturalWidth || 1) * scale);
        cv.height = Math.round((img.naturalHeight || 1) * scale);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        dataUrl = cv.toDataURL('image/jpeg', 0.82);
      }
    } catch (e) { /* keep original dataUrl */ }
    var m = dataUrl.match(/^data:([^;]+);base64,(.*)$/);
    return { dataUrl: dataUrl, mime: m ? m[1] : (file.type || 'image/jpeg'), base64: m ? m[2] : '' };
  }

  async function modelUnderstand(prompt) {
    var r = await fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: tok(), messages: [{ role: 'user', content: prompt }], speed: true })
    });
    var j = await r.json().catch(function () { return {}; });
    return (j && j.reply) ? String(j.reply) : '';
  }
  var VISION_CAT_AR = {
    timeout: 'مهلة تحليل الصورة خلصت',
    quota: 'حصة النموذج مضغوطة دلوقتي',
    network: 'الاتصال بالنموذج وقع',
    model: 'النموذج رجّع خطأ مؤقت',
    empty: 'النموذج رجّع رد فاضي',
    'bad-image': 'الصورة نفسها مش مقروءة للنموذج',
    'bad-request': 'طلب التحليل اترفض',
    auth: 'مفتاح النموذج مرفوض',
    'model-missing': 'الموديل مش متاح'
  };
  var VISION_TRANSIENT = { timeout: 1, quota: 1, network: 1, model: 1, empty: 1 };
  async function visionUnderstand(base64, mime, prompt) {
    var last = { text: '', category: 'network', attempts: 0 };
    for (var attempt = 0; attempt < 2; attempt++) {
      last.attempts = attempt + 1;
      try {
        var r = await fetch('/api/vision', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: tok(), image: base64, mime: mime, prompt: prompt })
        });
        var j = await r.json().catch(function () { return {}; });
        if (j && j.ok && j.reply) return { text: String(j.reply), category: '', attempts: attempt + 1 };
        last.category = (j && j.category) || (r.status === 401 ? 'auth' : 'model');
        last.detail = (j && j.detail) || '';
      } catch (e) {
        last.category = 'network';
        last.detail = String(e && e.message || e);
      }
      if (attempt === 0 && VISION_TRANSIENT[last.category]) {
        await new Promise(function (res) { setTimeout(res, 1200); });
        continue;
      }
      break;
    }
    return last;
  }

  function loadProjectsLocal() {
    var l58 = L58();
    var ps = null;
    try { ps = JSON.parse(localStorage.getItem('zx_projects') || 'null'); } catch (e) {}
    if (!Array.isArray(ps) || !ps.length) ps = l58 ? l58.seedProjects() : [];
    return l58 ? ps.map(l58.normalizeProject) : ps;
  }
  function saveProjectsLocal(ps) {
    try { localStorage.setItem('zx_projects', JSON.stringify(ps)); } catch (e) {}
    fetch('/api/search', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: tok(), action: 'proj_put', projects: ps })
    }).catch(function () {});
  }

  function appendLinkButtons(bubbleEl, brief, suggested, extraText) {
    var l58 = L58();
    if (!bubbleEl || !brief || !l58) return;
    var box = document.createElement('div');
    box.className = 'ta60links';
    var q = document.createElement('div');
    q.className = 'q';
    q.textContent = suggested ? '🔗 شكله تبع مشروع «' + suggested.name + '» — أربطه بيه؟' : '🔗 أربط الملف ده بمشروع؟';
    box.appendChild(q);
    var row = document.createElement('div');
    function linkBtn(p, label) {
      var b = document.createElement('button');
      b.className = 'act';
      b.textContent = label;
      b.onclick = function () {
        var ps = l58.applyBrief(loadProjectsLocal(), p.id, brief);
        saveProjectsLocal(ps);
        box.remove();
        var linked = ps.filter(function (x) { return x.id === p.id; })[0];
        botBubble('🔗 ربطت ملف «' + brief.fileName + '» بمشروع «' + p.name + '» وسجلت مهامه في اللي فاضل.\n' + l58.statusText(linked));
        histPush('assistant', 'ربطت ملف ' + brief.fileName + ' بمشروع ' + p.name);
      };
      return b;
    }
    if (suggested) row.appendChild(linkBtn(suggested, '✅ اربطه بـ' + suggested.name));
    var others = loadProjectsLocal().filter(function (p) { return !suggested || p.id !== suggested.id; });
    var moreBtn = document.createElement('button');
    moreBtn.className = 'act';
    moreBtn.textContent = suggested ? 'مشروع تاني…' : 'اختار مشروع';
    moreBtn.onclick = function () {
      moreBtn.remove();
      others.forEach(function (p) { row.appendChild(linkBtn(p, p.name)); });
    };
    if (others.length) row.appendChild(moreBtn);
    var skip = document.createElement('button');
    skip.className = 'act';
    skip.textContent = 'مش دلوقتي';
    skip.onclick = function () { box.remove(); };
    row.appendChild(skip);
    box.appendChild(row);
    bubbleEl.appendChild(box);
  }

  async function directSend(file) {
    if (!file) return;
    var l58 = L58();
    var plan = L.directSendPlan(file);
    var thumb = '';
    var payload = null;
    if (plan.kind === 'image') {
      try { payload = await imagePayload(file); thumb = payload.dataUrl; } catch (e) {}
    }
    // 1) the file lands in the chat NOW — before any processing
    userBubble(file, thumb);
    histPush('user', '[ملف رفعه تيفا: ' + file.name + ' (' + L.fmtSize(file.size) + ')]');
    var typing = botBubble('📂 وصلني الملف، بقرأه وبفهمه...');
    try {
      var projectsCtx = l58 ? l58.projectsContext(loadProjectsLocal()) : '';
      var brief = null, replyText = '', note = '', extraText = '';
      if (plan.kind === 'image') {
        if (!payload || !payload.base64) throw new Error('الصورة ما اتقرتش');
        var vres = await visionUnderstand(payload.base64, payload.mime, L.buildVisionPrompt(projectsCtx));
        var vtext = (vres && vres.text) || '';
        if (!vtext) throw new Error('تحليل الصورة وقف: ' + (VISION_CAT_AR[(vres && vres.category) || 'model'] || 'خطأ مؤقت') + ' بعد ' + ((vres && vres.attempts) || 1) + ' محاولة — جرّب تاني بعد دقيقة');
        extraText = vtext;
        brief = l58 ? l58.extractBrief(file.name, vtext) : null;
        replyText = L.composeReply(vtext, brief, l58 ? l58.briefText : null, '');
      } else if (plan.kind === 'text') {
        var got = await readTextFile(file);
        note = got.note || '';
        brief = l58 ? l58.extractBrief(file.name, got.text || '') : null;
        var redacted = l58 ? l58.redactSecrets(got.text || '').text : String(got.text || '');
        extraText = redacted;
        var mtext = '';
        try { mtext = await modelUnderstand(L.buildUnderstandPrompt(brief, redacted, projectsCtx)); } catch (e) { mtext = ''; }
        replyText = L.composeReply(mtext, brief, l58 ? l58.briefText : null, note);
      } else {
        replyText = 'وصلني الملف «' + file.name + '» بس نوعه مش من الأنواع اللي أقدر أقرأها دلوقتي (نص/جدول/JSON/وورد/PDF/صور). حوّله لواحد من دول وارفعه تاني وأنا أفهمه فورًا.';
      }
      var bubble = setBubble(typing, replyText);
      histPush('assistant', replyText);
      if (brief && l58) {
        var suggested = L.linkSuggestion(brief, loadProjectsLocal(), l58.matchProject, extraText);
        appendLinkButtons(bubble, brief, suggested, extraText);
      }
    } catch (e) {
      setBubble(typing, 'حصلت مشكلة وأنا بفهم الملف «' + file.name + '»: ' + String(e && e.message || e).slice(0, 140) + ' — جرّب ترفعه تاني.');
    }
  }

  // --- wiring: own attach button + intercept panel file input ---
  function wire() {
    var row = document.getElementById('row');
    if (row && !document.getElementById('ta60attach')) {
      var old = document.getElementById('ta58attach');
      if (old) old.style.display = 'none';
      var att = document.createElement('button');
      att.className = 'iconbtn';
      att.id = 'ta60attach';
      att.textContent = '📎';
      att.title = 'ارفع ملف أو صورة — بيترسل على طول وزيكو يفهمه';
      var picker = document.createElement('input');
      picker.type = 'file';
      picker.id = 'ta60picker';
      picker.accept = '.txt,.md,.csv,.json,.pdf,.docx,image/*,text/plain';
      picker.style.display = 'none';
      picker.addEventListener('change', function () {
        var f = picker.files && picker.files[0];
        picker.value = '';
        if (f) directSend(f);
      });
      att.onclick = function () { picker.click(); };
      row.insertBefore(att, row.firstChild);
      row.appendChild(picker);
    }
    // Panel file input: send directly and close the panel — no gating.
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || t.type !== 'file') return;
      if (t.id === 'ta60picker') return;
      var panel = document.getElementById('ta58panel');
      if (panel && panel.contains(t)) {
        e.stopPropagation();
        e.preventDefault();
        var f = t.files && t.files[0];
        t.value = '';
        panel.classList.remove('open');
        if (f) directSend(f);
      }
    }, true);
  }
  function init() { wire(); setTimeout(wire, 1500); setTimeout(wire, 4000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__ta60 = L;
  window.__ta60directSend = directSend;
})();
