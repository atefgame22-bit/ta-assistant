// ta-vault-v1 + ta-webtask-v1 + ta-skills-v1 — زيكو secure vault, website tasks,
// site workspace, and skill growth (Teva order 2026-12-15 23:26 Cairo).
// Vault crypto: PBKDF2(SHA-256, 210k) -> AES-GCM-256, all in the browser.
// The server stores ciphertext only; the PIN and plaintext never leave the device,
// are never sent to any LLM, and are never written to chat or the Hub.
(function () {
  'use strict';
  var MARK = 'ta-vault-v1', WMARK = 'ta-webtask-v1', SMARK = 'ta-skills-v1';
  function tok() { try { return localStorage.getItem('zx_token') || localStorage.getItem('ta_token') || sessionStorage.getItem('ta_token') || ''; } catch (e) { return ''; } }
  async function api(path, body) {
    var r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    return r.json();
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------------- crypto (WebCrypto) ----------------
  var enc = new TextEncoder(), dec = new TextDecoder();
  function b64(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
  function unb64(s) { var bin = atob(s), b = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b.buffer; }
  async function deriveKey(pin, saltB64) {
    var km = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: 210000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function encryptText(key, text) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(String(text)));
    return { iv: b64(iv.buffer), ct: b64(ct) };
  }
  async function decryptText(key, ivB64, ctB64) {
    var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(unb64(ivB64)) }, key, unb64(ctB64));
    return dec.decode(pt);
  }
  var VERIFY = 'ta-vault-ok';

  // ---------------- styles ----------------
  var css = [
    '.ta21panel{position:fixed;inset:0;z-index:60;background:rgba(5,8,16,.72);display:none;align-items:flex-end;justify-content:center}',
    '.ta21panel.open{display:flex}',
    '.ta21card{background:var(--panel,#12182b);color:var(--txt,#eef);width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px;border:1px solid var(--line,#2a3352)}',
    '.ta21card h3{margin:0 0 6px;font-size:18px}.ta21card p{font-size:13px;opacity:.85;line-height:1.6}',
    '.ta21card input,.ta21card select,.ta21card textarea{width:100%;min-height:44px;margin:6px 0;padding:10px;border-radius:10px;border:1px solid var(--line,#2a3352);background:rgba(255,255,255,.05);color:inherit;font-size:16px;box-sizing:border-box}',
    '.ta21btn{min-height:44px;padding:10px 14px;border-radius:10px;border:1px solid var(--line,#2a3352);background:rgba(255,255,255,.07);color:inherit;cursor:pointer;font-size:14px;margin:4px 2px}',
    '.ta21btn.primary{background:#f5b301;color:#141414;font-weight:700;border-color:#f5b301}',
    '.ta21btn.danger{border-color:#e05252;color:#ff9a9a}',
    '.ta21row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.ta21item{border:1px solid var(--line,#2a3352);border-radius:12px;padding:10px;margin:8px 0}',
    '.ta21mask{font-family:monospace;letter-spacing:2px;opacity:.8;word-break:break-all}',
    '.ta21warn{background:rgba(245,179,1,.12);border:1px solid rgba(245,179,1,.5);border-radius:10px;padding:10px;font-size:13px;line-height:1.6}',
    '.ta21ok{color:#7ee2a0}.ta21bad{color:#ff9a9a}',
    '.ta21chip{display:inline-block;border:1px solid var(--line,#2a3352);border-radius:999px;padding:4px 10px;margin:2px;font-size:12px}',
    '#ta21fab{position:fixed;right:10px;left:auto;/*ta-fab-rail-v1*/bottom:calc(var(--composer-h,120px) + var(--kb-inset,0px) + 66px);z-index:46;display:flex;flex-direction:column;gap:6px}',
    '#ta21fab button{width:48px;height:48px;border-radius:16px;border:1px solid var(--line,#2a3352);background:var(--panel2,#1a2138);color:var(--txt,#eef);font-size:20px;cursor:pointer;opacity:.75}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function makePanel(id, title) {
    var wrap = el('div', 'ta21panel'); wrap.id = id;
    var card = el('div', 'ta21card');
    var head = el('div', 'ta21row');
    var h = el('h3', null, title); h.style.flex = '1';
    var x = el('button', 'ta21btn', '✕ إغلاق');
    x.onclick = function () { wrap.classList.remove('open'); if (id === 'ta21vault') lockVault(); };
    head.appendChild(h); head.appendChild(x);
    var body = el('div'); body.id = id + 'Body';
    card.appendChild(head); card.appendChild(body); wrap.appendChild(card);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) { wrap.classList.remove('open'); if (id === 'ta21vault') lockVault(); } });
    document.body.appendChild(wrap);
    return { wrap: wrap, body: body };
  }
  var vaultP = makePanel('ta21vault', '🔐 الخزنة الآمنة');
  var webP = makePanel('ta21web', '🌐 مهمة موقع');
  var siteP = makePanel('ta21site', '🛠️ مشروع موقع');
  var skillP = makePanel('ta21skills', '🧠 مهاراتي');

  // ---------------- vault ----------------
  var vault = { doc: null, key: null, pin: null, timer: null, loaded: false };
  function lockVault() { vault.key = null; vault.pin = null; if (vault.timer) clearTimeout(vault.timer); }
  function armLock() {
    if (vault.timer) clearTimeout(vault.timer);
    vault.timer = setTimeout(function () { lockVault(); renderVault(); }, 5 * 60 * 1000);
  }
  async function loadVault() {
    var r = await api('/api/search', { action: 'vault_get' });
    vault.doc = r && r.doc ? r.doc : null;
    vault.loaded = true;
    return vault.doc;
  }
  async function saveVault() {
    var r = await api('/api/search', { action: 'vault_put', doc: vault.doc });
    if (!r || !r.ok) throw new Error((r && r.error) || 'حفظ فشل');
    return r;
  }
  function pinRow(label, btnText, onGo) {
    var d = el('div');
    d.appendChild(el('p', null, label));
    var inp = el('input'); inp.type = 'password'; inp.inputMode = 'numeric'; inp.autocomplete = 'off'; inp.placeholder = 'رمز PIN';
    var btn = el('button', 'ta21btn primary', btnText);
    btn.onclick = function () { onGo(inp.value); inp.value = ''; };
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') btn.click(); });
    d.appendChild(inp); d.appendChild(btn);
    return d;
  }
  async function renderVault() {
    var b = vaultP.body; b.innerHTML = '';
    if (!vault.loaded) { b.appendChild(el('p', null, 'بنحمّل الخزنة…')); await loadVault(); }
    if (!vault.doc) {
      b.appendChild(el('p', null, 'لسه مفيش خزنة. اعمل واحدة برمز PIN تختاره — التشفير بيتم على موبايلك، والسيرفر بيخزن نسخة مشفرة بس.'));
      var p1 = el('input'); p1.type = 'password'; p1.inputMode = 'numeric'; p1.placeholder = 'PIN جديد (4 أرقام على الأقل)';
      var p2 = el('input'); p2.type = 'password'; p2.inputMode = 'numeric'; p2.placeholder = 'أعد كتابة PIN';
      var go = el('button', 'ta21btn primary', 'إنشاء الخزنة');
      var msg = el('p');
      go.onclick = async function () {
        if (p1.value.length < 4) { msg.textContent = 'PIN قصير زيادة'; msg.className = 'ta21bad'; return; }
        if (p1.value !== p2.value) { msg.textContent = 'الرمزان مش زي بعض'; msg.className = 'ta21bad'; return; }
        try {
          var salt = b64(crypto.getRandomValues(new Uint8Array(16)).buffer);
          var key = await deriveKey(p1.value, salt);
          var ver = await encryptText(key, VERIFY);
          vault.doc = { v: 1, salt: salt, verifier: ver, entries: [] };
          await saveVault();
          vault.key = key; vault.pin = p1.value; armLock(); renderVault();
        } catch (e) { msg.textContent = 'فشل: ' + e.message; msg.className = 'ta21bad'; }
      };
      b.appendChild(p1); b.appendChild(p2); b.appendChild(go); b.appendChild(msg);
      return;
    }
    if (!vault.key) {
      b.appendChild(pinRow('الخزنة مقفولة. دخّل PIN عشان تفتح (بتتقفل لوحدها بعد 5 دقائق خمول):', 'افتح الخزنة', async function (pin) {
        try {
          var key = await deriveKey(pin, vault.doc.salt);
          var ok = await decryptText(key, vault.doc.verifier.iv, vault.doc.verifier.ct);
          if (ok !== VERIFY) throw new Error('bad');
          vault.key = key; vault.pin = pin; armLock(); renderVault();
        } catch (e) { var m = el('p', 'ta21bad', 'PIN غلط'); b.appendChild(m); }
      }));
      return;
    }
    armLock();
    b.appendChild(el('p', 'ta21ok', 'الخزنة مفتوحة ✓ — القيم متشفرة على جهازك، وما بتتبعتش لأي نموذج ذكاء اصطناعي.'));
    var list = el('div');
    vault.doc.entries.forEach(function (e) {
      var item = el('div', 'ta21item');
      var top = el('div', 'ta21row');
      top.appendChild(el('strong', null, e.label));
      top.appendChild(el('span', 'ta21chip', e.type));
      if (e.serverEnabled) top.appendChild(el('span', 'ta21chip', 'سيرفر: ' + e.envName));
      item.appendChild(top);
      var mask = el('div', 'ta21mask', '••••••••');
      item.appendChild(mask);
      var row = el('div', 'ta21row');
      var reveal = el('button', 'ta21btn', '👁 إظهار');
      reveal.onclick = function () {
        var pr = pinRow('أعد كتابة PIN للإظهار:', 'إظهار', async function (pin) {
          try {
            var key = await deriveKey(pin, vault.doc.salt);
            var val = await decryptText(key, e.iv, e.ct);
            mask.textContent = val; mask.style.letterSpacing = '0';
            setTimeout(function () { mask.textContent = '••••••••'; mask.style.letterSpacing = '2px'; }, 15000);
            pr.remove();
          } catch (err) { mask.textContent = 'PIN غلط'; }
        });
        item.appendChild(pr);
      };
      var copy = el('button', 'ta21btn', '📋 نسخ');
      copy.onclick = async function () {
        try { var val = await decryptText(vault.key, e.iv, e.ct); await navigator.clipboard.writeText(val); copy.textContent = '✓ اتنسخ'; setTimeout(function () { copy.textContent = '📋 نسخ'; }, 2000); }
        catch (err) { copy.textContent = 'فشل النسخ'; }
      };
      var srv = el('button', 'ta21btn', e.serverEnabled ? '⚙️ السيرفر مفعّل' : '⚙️ استخدام في السيرفر');
      srv.onclick = function () { serverEnableFlow(item, e); };
      var del = el('button', 'ta21btn danger', 'حذف');
      del.onclick = async function () {
        if (!confirm('احذف «' + e.label + '» نهائيًا؟')) return;
        vault.doc.entries = vault.doc.entries.filter(function (x) { return x.id !== e.id; });
        await saveVault(); renderVault();
      };
      row.appendChild(reveal); row.appendChild(copy); row.appendChild(srv); row.appendChild(del);
      item.appendChild(row);
      list.appendChild(item);
    });
    b.appendChild(list);
    var add = el('div', 'ta21item');
    add.appendChild(el('strong', null, '➕ إضافة سر جديد'));
    add.appendChild(el('p', null, 'اكتب القيمة هنا بنفسك بس — ما تكتبهاش في الشات ولا في الغرفة أبدًا.'));
    var lab = el('input'); lab.placeholder = 'الاسم (مثال: Gmail app password)';
    var typ = el('select');
    [['api_key', 'مفتاح API'], ['token', 'توكن'], ['app_password', 'كلمة سر تطبيق'], ['note', 'ملحوظة سرية']].forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; typ.appendChild(op); });
    var val = el('input'); val.type = 'password'; val.autocomplete = 'off'; val.placeholder = 'القيمة السرية';
    var addBtn = el('button', 'ta21btn primary', 'تشفير وحفظ');
    var addMsg = el('p');
    addBtn.onclick = async function () {
      if (!lab.value.trim() || !val.value) { addMsg.textContent = 'الاسم والقيمة مطلوبين'; addMsg.className = 'ta21bad'; return; }
      try {
        var encd = await encryptText(vault.key, val.value);
        vault.doc.entries.push({ id: 'e' + Date.now().toString(36), label: lab.value.trim().slice(0, 80), type: typ.value, iv: encd.iv, ct: encd.ct, serverEnabled: false, envName: '', updated: new Date().toISOString() });
        await saveVault(); val.value = ''; renderVault();
      } catch (e) { addMsg.textContent = 'فشل: ' + e.message; addMsg.className = 'ta21bad'; }
    };
    add.appendChild(lab); add.appendChild(typ); add.appendChild(val); add.appendChild(addBtn); add.appendChild(addMsg);
    b.appendChild(add);
    var lockBtn = el('button', 'ta21btn', '🔒 اقفل الخزنة دلوقتي');
    lockBtn.onclick = function () { lockVault(); renderVault(); };
    b.appendChild(lockBtn);
  }
  function serverEnableFlow(item, e) {
    var d = el('div', 'ta21item');
    d.innerHTML = '<div class="ta21warn">⚠️ «استخدام في السيرفر» بينسخ القيمة مرة واحدة لمتغير مشفر على Vercel عشان زيكو يستخدمها في شغله (زي مفتاح Gemini). القيمة بتتفك على موبايلك وبتتبعت باتصال مشفر، وما بتتخزنش في أي حتة تانية. فعّلها بس للمفاتيح اللي عايز زيكو يشتغل بيها فعلًا.</div>';
    var env = el('input'); env.placeholder = 'اسم المتغير (مثال: GEMINI_API_KEY_3)'; env.value = e.envName || '';
    var go = el('button', 'ta21btn primary', 'تفعيل على السيرفر');
    var msg = el('p');
    go.onclick = async function () {
      var name = env.value.trim().toUpperCase();
      if (!/^[A-Z][A-Z0-9_]{2,60}$/.test(name)) { msg.textContent = 'اسم متغير غير صالح (حروف كبيرة وأرقام و_)'; msg.className = 'ta21bad'; return; }
      try {
        var val = await decryptText(vault.key, e.iv, e.ct);
        var r = await api('/api/search', { action: 'vault_enable_server', envName: name, value: val });
        if (!r || !r.ok) throw new Error((r && r.error) || 'فشل');
        e.serverEnabled = true; e.envName = name;
        await saveVault();
        msg.textContent = '✓ ' + (r.note || 'اتفعّل'); msg.className = 'ta21ok';
        setTimeout(renderVault, 1200);
      } catch (err) { msg.textContent = 'فشل: ' + err.message; msg.className = 'ta21bad'; }
    };
    d.appendChild(env); d.appendChild(go); d.appendChild(msg);
    item.appendChild(d);
  }
  async function openVault() { vaultP.wrap.classList.add('open'); await renderVault(); }

  // ---------------- website tasks ----------------
  var webState = { url: '', task: '', structure: null, plan: [], recipes: [] };
  function renderWeb() {
    var b = webP.body; b.innerHTML = '';
    b.appendChild(el('p', null, 'حط رابط الموقع واكتب المهمة. زيكو بيقرأ الصفحة ويقترح خطة وينفّذ خطوات القراءة والاستخراج، وأي إرسال فورم بيستنى كلمتك «نفّذ». الحقول الحساسة (كلمات سر/أكواد) ما بتتملّاش هنا أبدًا — دي خطواتك في متصفحك.'));
    var url = el('input'); url.placeholder = 'https://example.com'; url.value = webState.url;
    var task = el('textarea'); task.placeholder = 'المهمة (مثال: هات أسعار الباقات ولخّصها)'; task.value = webState.task;
    var go = el('button', 'ta21btn primary', 'اقرأ الصفحة واعمل خطة');
    var out = el('div');
    go.onclick = async function () {
      webState.url = url.value.trim(); webState.task = task.value.trim();
      out.innerHTML = '<p>بنقرأ الصفحة…</p>';
      var r = await api('/api/search', { action: 'webtask_read', url: webState.url, task: webState.task });
      if (!r || !r.ok) { out.innerHTML = '<p class="ta21bad">' + esc((r && r.error) || 'فشل') + '</p>'; return; }
      webState.structure = r.structure; webState.plan = r.plan; webState.recipes = r.recipes || [];
      renderWebResult(out, r);
      api('/api/search', { action: 'webtask_log', url: webState.url, task: webState.task, result: 'قراءة + خطة: ' + (r.structure.title || ''), ok: true });
    };
    b.appendChild(url); b.appendChild(task); b.appendChild(go); b.appendChild(out);
    if (webState.structure) renderWebResult(out, { structure: webState.structure, plan: webState.plan, recipes: webState.recipes });
  }
  function renderWebResult(out, r) {
    out.innerHTML = '';
    if (r.recipes && r.recipes.length) {
      var rec = el('div', 'ta21item');
      rec.appendChild(el('strong', null, '🧠 مهارة سابقة تنفع هنا:'));
      r.recipes.forEach(function (x) { rec.appendChild(el('p', null, '• ' + x.taskType + ' (نجحت ' + (x.success || 1) + ' مرة) — خطواتها: ' + (x.steps || []).join(' ← '))); });
      out.appendChild(rec);
    }
    var plan = el('div', 'ta21item');
    plan.appendChild(el('strong', null, '📋 الخطة'));
    (r.plan || []).forEach(function (s, i) { plan.appendChild(el('p', null, (i + 1) + '. ' + s.text + (s.auto ? ' ✅ تلقائي' : ' ⏸ بيستنى تأكيدك'))); });
    out.appendChild(plan);
    var sum = el('div', 'ta21item');
    sum.appendChild(el('strong', null, '📄 ملخص الصفحة: ' + (r.structure.title || '')));
    sum.appendChild(el('p', null, (r.structure.text || '').slice(0, 1200)));
    if (r.structure.links && r.structure.links.length) {
      var lr = el('div', 'ta21row');
      r.structure.links.slice(0, 12).forEach(function (l) { var a = el('a', 'ta21chip', l.text || l.href); a.href = l.href; a.target = '_blank'; a.rel = 'noopener'; lr.appendChild(a); });
      sum.appendChild(lr);
    }
    out.appendChild(sum);
    (r.structure.forms || []).forEach(function (f, fi) {
      var fd = el('div', 'ta21item');
      fd.appendChild(el('strong', null, '📝 فورم ' + (fi + 1) + ' — ' + f.method.toUpperCase() + ' → ' + f.action));
      var inputs = {};
      f.fields.forEach(function (fld) {
        var inp = el('input'); inp.placeholder = fld.label + (fld.required ? ' *' : '');
        if (fld.credential) { inp.disabled = true; inp.placeholder = fld.label + ' 🔒 (حساس — املاه في متصفحك إنت)'; }
        inputs[fld.name] = { inp: inp, fld: fld };
        fd.appendChild(inp);
      });
      var sub = el('button', 'ta21btn primary', 'نفّذ الإرسال');
      var res = el('p');
      sub.onclick = async function () {
        var fields = {};
        Object.keys(inputs).forEach(function (k) { if (!inputs[k].fld.credential && inputs[k].inp.value) fields[k] = inputs[k].inp.value; });
        res.textContent = 'بنرسل…';
        var rr = await api('/api/search', { action: 'webtask_submit', formAction: f.action, method: f.method, fields: fields, confirm: 'نفّذ' });
        if (!rr || !rr.ok) { res.textContent = 'فشل: ' + ((rr && rr.error) || ''); res.className = 'ta21bad'; return; }
        res.textContent = '✓ اترسل (' + rr.status + ') — ' + (rr.title || '') + ': ' + (rr.text || '').slice(0, 300); res.className = 'ta21ok';
        api('/api/search', { action: 'webtask_log', url: webState.url, task: webState.task, result: 'فورم اترسل → ' + rr.finalUrl, ok: true });
        saveRecipeFromTask(['قراءة الصفحة', 'استخراج البنية', 'ملء الحقول غير الحساسة', 'إرسال بعد تأكيد تيفا']);
      };
      fd.appendChild(sub); fd.appendChild(res);
      out.appendChild(fd);
    });
    var learn = el('button', 'ta21btn', '🧠 احفظ دي كمهارة');
    learn.onclick = function () { saveRecipeFromTask((r.plan || []).map(function (s) { return s.text; })); learn.textContent = '✓ اتحفظت'; };
    out.appendChild(learn);
  }
  async function saveRecipeFromTask(steps) {
    var pitfalls = [];
    if (webState.structure && webState.structure.forms && webState.structure.forms.some(function (f) { return f.fields.some(function (x) { return x.credential; }); })) pitfalls.push('فيه حقول حساسة — بتتملى في متصفح تيفا بس');
    await api('/api/search', { action: 'recipe_save', taskType: webState.task || 'مهمة موقع', url: webState.url, task: webState.task, steps: steps, pitfalls: pitfalls });
  }

  // ---------------- site workspace ----------------
  async function renderSite() {
    var b = siteP.body; b.innerHTML = '<p>بنحمّل مشاريعك…</p>';
    var r = await api('/api/github', { action: 'list' });
    b.innerHTML = '';
    b.appendChild(el('p', null, 'اختار مشروع، عدّل ملفاته، وعاين، وانشر ببوابة «نشر مؤكد».'));
    if (!r || !r.ok) { b.appendChild(el('p', 'ta21bad', 'GitHub مش مربوط أو فشل التحميل')); return; }
    var sel = el('select');
    (r.repos || []).forEach(function (x) { var op = el('option', null, x.name); op.value = x.name; sel.appendChild(op); });
    var path = el('input'); path.placeholder = 'مسار الملف (مثال: index.html)';
    var load = el('button', 'ta21btn', 'افتح الملف');
    var editor = el('textarea'); editor.style.minHeight = '180px'; editor.placeholder = 'محتوى الملف هيظهر هنا';
    var save = el('button', 'ta21btn primary', 'حفظ على GitHub');
    var preview = el('button', 'ta21btn', '👁 معاينة المشروع');
    var pubInp = el('input'); pubInp.placeholder = 'اكتب «نشر مؤكد» للنشر';
    var pub = el('button', 'ta21btn danger', '🚀 نشر');
    var msg = el('p');
    load.onclick = async function () {
      var g = await api('/api/github', { action: 'get_file', repo: sel.value, path: path.value.trim() });
      if (g && g.ok) { editor.value = g.content || ''; msg.textContent = 'اتفتح ✓'; msg.className = 'ta21ok'; }
      else { msg.textContent = 'فشل الفتح: ' + ((g && g.error) || ''); msg.className = 'ta21bad'; }
    };
    save.onclick = async function () {
      var g = await api('/api/github', { action: 'put_file', repo: sel.value, path: path.value.trim(), content: editor.value });
      msg.textContent = g && g.ok ? '✓ اتحفظ' : 'فشل: ' + ((g && g.error) || ''); msg.className = g && g.ok ? 'ta21ok' : 'ta21bad';
      if (g && g.ok) api('/api/search', { action: 'recipe_save', taskType: 'تعديل ملف موقع', url: 'https://github.com', task: 'edit ' + sel.value + '/' + path.value.trim(), steps: ['فتح الملف', 'تعديل', 'حفظ على GitHub'], pitfalls: [] });
    };
    preview.onclick = function () { window.open('https://github.com/atefgame22-bit/' + encodeURIComponent(sel.value), '_blank'); };
    pub.onclick = async function () {
      if (pubInp.value.trim() !== 'نشر مؤكد') { msg.textContent = 'اكتب «نشر مؤكد» بالحرف'; msg.className = 'ta21bad'; return; }
      var d = await api('/api/deploy', { action: 'vercel_deploy', confirm: 'نشر مؤكد' });
      msg.textContent = d && d.ok ? '✓ النشر بدأ' : 'النشر: ' + ((d && d.error) || 'غير متاح من هنا — الحفظ على GitHub بينشر تلقائيًا للمشاريع المربوطة'); msg.className = d && d.ok ? 'ta21ok' : 'ta21bad';
    };
    [sel, path, load, editor, save, preview, pubInp, pub, msg].forEach(function (x) { b.appendChild(x); });
  }

  // ---------------- skills ----------------
  async function renderSkills() {
    var b = skillP.body; b.innerHTML = '<p>بنحمّل المهارات…</p>';
    var r = await api('/api/search', { action: 'recipe_list' });
    b.innerHTML = '';
    if (!r || !r.ok) { b.appendChild(el('p', 'ta21bad', 'فشل التحميل')); return; }
    b.appendChild(el('p', null, 'كل مهمة موقع ناجحة بتتحول لمهارة يعيد زيكو استخدامها. المهارات: ' + (r.recipes || []).length));
    (r.recipes || []).forEach(function (x) {
      var d = el('div', 'ta21item');
      d.appendChild(el('strong', null, '🧠 ' + x.taskType + (x.host ? ' — ' + x.host : '')));
      d.appendChild(el('p', null, 'نجحت ' + (x.success || 1) + ' مرة • الخطوات: ' + (x.steps || []).join(' ← ')));
      if (x.pitfalls && x.pitfalls.length) d.appendChild(el('p', null, '⚠️ ' + x.pitfalls.join('؛ ')));
      b.appendChild(d);
    });
    if (r.recentTasks && r.recentTasks.length) {
      b.appendChild(el('strong', null, 'آخر مهام:'));
      r.recentTasks.forEach(function (t) { b.appendChild(el('p', null, '• ' + (t.ok ? '✓' : '✗') + ' ' + t.task + ' — ' + t.url)); });
    }
  }

  // ---------------- buttons + «افتح الخزنة» command ----------------
  window.__ta21openVault = openVault;
  // Header 🔐 (and its duplicate chip) opened the legacy notes vault; the
  // secure vault is the vault now — rewire both to openVault (2026-12-16).
  function wireHeaderVault() {
    document.querySelectorAll('#vaultBtn').forEach(function (b) {
      b.onclick = function () { openVault(); };
    });
  }
  function addButtons() {
    wireHeaderVault();
    var drawer = document.getElementById('taDrawer');
    var defs = [
      ['🔐 الخزنة الآمنة', function () { openVault(); }],
      ['🌐 مهمة موقع', function () { webP.wrap.classList.add('open'); renderWeb(); }],
      ['🛠️ مشروع موقع', function () { siteP.wrap.classList.add('open'); renderSite(); }],
      ['🧠 مهاراتي', function () { skillP.wrap.classList.add('open'); renderSkills(); }]
    ];
    if (drawer) {
      var sec = el('div'); sec.id = 'ta21drawerSec';
      sec.appendChild(el('strong', null, '🔐 الخزنة والمواقع والمهارات'));
      defs.forEach(function (d) { var b = el('button', 'ta21btn', d[0]); b.onclick = function () { d[1](); }; sec.appendChild(b); });
      drawer.appendChild(sec);
    } else {
      var fab = el('div'); fab.id = 'ta21fab';
      defs.forEach(function (d) { var b = el('button', null, d[0].split(' ')[0]); b.title = d[0]; b.onclick = d[1]; fab.appendChild(b); });
      document.body.appendChild(fab);
    }
  }
  function hookVaultCommand() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var sendBtn = t && (t.id === 'sendBtn' || (t.closest && t.closest('#sendBtn')));
      if (!sendBtn) return;
      var inp = document.querySelector('#composer textarea, #composer input, textarea#msg, #msg');
      if (inp && /افتح الخزنة|الخزنة الآمنة|open vault/i.test(inp.value || '')) {
        e.preventDefault(); e.stopPropagation();
        inp.value = ''; openVault();
      }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var inp = e.target;
      if (inp && /افتح الخزنة|الخزنة الآمنة|open vault/i.test(inp.value || '')) { e.preventDefault(); inp.value = ''; openVault(); }
    }, true);
  }
  function init() { addButtons(); hookVaultCommand(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta21 = { openVault: openVault, renderWeb: renderWeb, renderSkills: renderSkills, mark: MARK + ' ' + WMARK + ' ' + SMARK };
})();
